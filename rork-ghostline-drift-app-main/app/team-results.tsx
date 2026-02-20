import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  ActivityIndicator,
  Share,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Trophy,
  Users,
  TrendingUp,
  Gauge,
  Clock,
  Zap,
  ArrowRight,
  CheckCircle,
  XCircle,
  Share2,
  X,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getTeamSession, getTeamSessionMembers, completeTeamSession, TeamSession, TeamMember, getUserTeamSessions } from '@/services/api';
import { loadRun, StoredRun } from '@/services/runStorage';
import { getResponsivePadding } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import { msToMph, radToDeg } from '@/utils/telemetry';

const log = createLogger('TeamResults');

// Team member colors for GPS overlay
const TEAM_COLORS = ['#3B82F6', '#10B981', '#FBBF24', '#EF4444', '#8B5CF6', '#EC4899'];

export default function TeamResultsScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sessionId } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [session, setSession] = useState<TeamSession | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [memberRuns, setMemberRuns] = useState<Map<string, StoredRun>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamScore, setTeamScore] = useState<number>(0);

  useEffect(() => {
    if (sessionId && typeof sessionId === 'string') {
      loadTeamResults(sessionId);
    }
  }, [sessionId]);

  const loadTeamResults = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);
      log.info('Loading team results', { sessionId: id });

      // Load session
      const sessionData = await getTeamSession(id);
      if (!sessionData) {
        throw new Error('Team session not found');
      }
      setSession(sessionData);

      // Load members
      const membersData = await getTeamSessionMembers(id);
      setMembers(membersData);

      // Load all member runs
      const runsMap = new Map<string, StoredRun>();
      let totalScore = 0;

      for (const member of membersData) {
        if (member.run_id) {
          try {
            const run = await loadRun(member.run_id);
            if (run) {
              runsMap.set(member.user_id, run);
              if (run.onlineScore?.overall) {
                totalScore += run.onlineScore.overall;
              }
            }
          } catch (err: any) {
            log.warn('Failed to load member run', { memberId: member.user_id, error: err });
          }
        }
      }

      setMemberRuns(runsMap);
      setTeamScore(totalScore);

      // If session is not completed but all members have runs, complete it
      if (sessionData.status !== 'results' && runsMap.size >= 2) {
        const allMembersHaveRuns = membersData.filter(m => m.run_id).length === membersData.length;
        if (allMembersHaveRuns && sessionData.team_lead_id === user?.id) {
          try {
            await completeTeamSession(id);
            // Reload session
            const updatedSession = await getTeamSession(id);
            if (updatedSession) {
              setSession(updatedSession);
            }
          } catch (err: any) {
            log.warn('Failed to complete team session', err);
          }
        }
      }

      log.info('Team results loaded', {
        memberCount: membersData.length,
        runsCount: runsMap.size,
        teamScore: totalScore,
      });
    } catch (err: any) {
      log.error('Failed to load team results', err);
      setError(err.message || 'Failed to load team results');
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreBreakdown = (run: StoredRun | null) => {
    if (!run?.onlineScore) return null;
    return {
      angle: run.onlineScore.angleScore || 0,
      line: run.onlineScore.lineScore || 0,
      style: run.onlineScore.styleScore || 0,
      overall: run.onlineScore.overall || 0,
    };
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.text }]}>Loading team results...</Text>
        </View>
      </View>
    );
  }

  if (error || !session) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.errorContainer, { backgroundColor: colors.surface }]}>
          <XCircle size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.text }]}>{error || 'Team session not found'}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={() => router.back()}
          >
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const sortedMembers = [...members].sort((a, b) => {
    const runA = memberRuns.get(a.user_id);
    const runB = memberRuns.get(b.user_id);
    const scoreA = runA?.onlineScore?.overall || 0;
    const scoreB = runB?.onlineScore?.overall || 0;
    return scoreB - scoreA;
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Team Score Banner */}
        <View style={[styles.scoreBanner, { backgroundColor: colors.surface }]}>
          <Users size={48} color={colors.primary} />
          <Text style={[styles.teamName, { color: colors.text }]}>{session.team_name}</Text>
          <Text style={[styles.teamScore, { color: colors.primary }]}>
            {teamScore.toLocaleString()}
          </Text>
          <Text style={[styles.teamScoreLabel, { color: colors.textSecondary }]}>
            Total Team Score
          </Text>
          <Text style={[styles.memberCount, { color: colors.textSecondary }]}>
            {members.length} {members.length === 1 ? 'Member' : 'Members'}
          </Text>
        </View>

        {/* Team Members Results */}
        <View style={[styles.resultsCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.resultsTitle, { color: colors.text }]}>Team Member Results</Text>
          
          {sortedMembers.map((member, index) => {
            const run = memberRuns.get(member.user_id);
            const breakdown = getScoreBreakdown(run || null);
            const memberColor = TEAM_COLORS[index % TEAM_COLORS.length];
            const isTeamLead = member.user_id === session.team_lead_id;

            return (
              <View
                key={member.id}
                style={[styles.memberResultCard, { backgroundColor: colors.background, borderLeftColor: memberColor }]}
              >
                <View style={styles.memberResultHeader}>
                  <View style={styles.memberResultInfo}>
                    <View style={[styles.memberColorDot, { backgroundColor: memberColor }]} />
                    <View>
                      <Text style={[styles.memberResultName, { color: colors.text }]}>
                        {member.user?.username || 'Unknown'}
                        {isTeamLead && (
                          <Text style={[styles.leadBadge, { color: colors.primary }]}> (Lead)</Text>
                        )}
                      </Text>
                      {run && (
                        <Text style={[styles.memberResultScore, { color: colors.primary }]}>
                          Score: {breakdown?.overall || 0}/100
                        </Text>
                      )}
                      {!run && (
                        <Text style={[styles.memberResultStatus, { color: colors.textSecondary }]}>
                          No run submitted
                        </Text>
                      )}
                    </View>
                  </View>
                  {run && (
                    <TouchableOpacity
                      style={styles.viewRunButton}
                      onPress={() => router.push(`/run-detail?runId=${run.id}&teamSessionId=${sessionId}`)}
                    >
                      <Text style={[styles.viewRunText, { color: colors.primary }]}>View</Text>
                      <ArrowRight size={16} color={colors.primary} />
                    </TouchableOpacity>
                  )}
                </View>

                {breakdown && (
                  <View style={styles.breakdownRow}>
                    <View style={styles.breakdownItem}>
                      <Gauge size={14} color={colors.primary} />
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Angle</Text>
                      <Text style={[styles.breakdownValue, { color: colors.text }]}>{breakdown.angle}</Text>
                    </View>
                    <View style={styles.breakdownItem}>
                      <TrendingUp size={14} color={colors.primary} />
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Line</Text>
                      <Text style={[styles.breakdownValue, { color: colors.text }]}>{breakdown.line}</Text>
                    </View>
                    <View style={styles.breakdownItem}>
                      <Zap size={14} color={colors.primary} />
                      <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Style</Text>
                      <Text style={[styles.breakdownValue, { color: colors.text }]}>{breakdown.style}</Text>
                    </View>
                  </View>
                )}

                {run && run.samples.length > 0 && (
                  <View style={styles.runStats}>
                    <View style={styles.runStat}>
                      <Clock size={12} color={colors.textSecondary} />
                      <Text style={[styles.runStatText, { color: colors.textSecondary }]}>
                        {run.duration.toFixed(1)}s
                      </Text>
                    </View>
                    <View style={styles.runStat}>
                      <Gauge size={12} color={colors.textSecondary} />
                      <Text style={[styles.runStatText, { color: colors.textSecondary }]}>
                        {msToMph(run.samples[0]?.speed || 0).toFixed(0)} mph
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/team-tandem')}
          >
            <Users size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Challenge Again</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
            onPress={async () => {
              try {
                const shareText = `Team ${session.team_name} scored ${teamScore.toLocaleString()} points in Team Tandem! 🏎️\n\nCheck out our team drift session on GHOSTLINE!`;
                await Share.share({
                  message: shareText,
                  title: 'Team Tandem Results',
                });
                log.info('Team results shared successfully');
              } catch (error: any) {
                log.error('Failed to share team results', error);
                Alert.alert('Share Error', error?.message || 'Failed to share results');
              }
            }}
          >
            <Share2 size={20} color={colors.text} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>Export</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }]}
            onPress={() => router.back()}
          >
            <X size={20} color={colors.text} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>Close</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    borderRadius: 12,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  scoreBanner: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
    marginBottom: 16,
  },
  teamName: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 16,
    marginBottom: 8,
  },
  teamScore: {
    fontSize: 48,
    fontWeight: '800',
    marginBottom: 4,
  },
  teamScoreLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  memberCount: {
    fontSize: 12,
  },
  resultsCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  memberResultCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  memberResultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  memberResultInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  memberResultName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  leadBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  memberResultScore: {
    fontSize: 14,
    fontWeight: '600',
  },
  memberResultStatus: {
    fontSize: 12,
  },
  viewRunButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewRunText: {
    fontSize: 14,
    fontWeight: '600',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  breakdownItem: {
    alignItems: 'center',
    gap: 4,
  },
  breakdownLabel: {
    fontSize: 10,
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  runStats: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
  },
  runStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  runStatText: {
    fontSize: 12,
  },
  actionsContainer: {
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

