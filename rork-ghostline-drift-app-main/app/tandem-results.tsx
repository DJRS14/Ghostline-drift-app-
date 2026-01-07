import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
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
import { getTandemChallenge } from '@/services/api';
import { loadRun, StoredRun } from '@/services/runStorage';
import { getResponsivePadding } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import { msToMph, radToDeg } from '@/utils/telemetry';

const log = createLogger('TandemResults');

export default function TandemResultsScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tandemId } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [tandem, setTandem] = useState<any>(null);
  const [challengerRun, setChallengerRun] = useState<StoredRun | null>(null);
  const [opponentRun, setOpponentRun] = useState<StoredRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tandemId && typeof tandemId === 'string') {
      loadTandemResults(tandemId);
    }
  }, [tandemId]);

  const loadTandemResults = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);
      log.info('Loading tandem results', { tandemId: id });

      // Load tandem challenge
      const tandemData = await getTandemChallenge(id);
      if (!tandemData) {
        throw new Error('Tandem challenge not found');
      }
      setTandem(tandemData);

      // Load both runs
      let loadedChallengerRun: StoredRun | null = null;
      let loadedOpponentRun: StoredRun | null = null;

      if (tandemData.challenger_run_id) {
        try {
          const run = await loadRun(tandemData.challenger_run_id);
          loadedChallengerRun = run;
          setChallengerRun(run);
          log.info('Challenger run loaded', { runId: tandemData.challenger_run_id });
        } catch (err: any) {
          log.warn('Failed to load challenger run', { runId: tandemData.challenger_run_id, error: err });
        }
      }

      if (tandemData.opponent_run_id) {
        try {
          const run = await loadRun(tandemData.opponent_run_id);
          loadedOpponentRun = run;
          setOpponentRun(run);
          log.info('Opponent run loaded', { runId: tandemData.opponent_run_id });
        } catch (err: any) {
          log.warn('Failed to load opponent run', { runId: tandemData.opponent_run_id, error: err });
        }
      }

      log.info('Tandem results loaded', {
        tandemId: id,
        hasChallengerRun: !!loadedChallengerRun,
        hasOpponentRun: !!loadedOpponentRun,
        winnerId: tandemData.winner_id,
        status: tandemData.status,
      });
    } catch (err: any) {
      log.error('Failed to load tandem results', err);
      setError(err.message || 'Failed to load tandem results');
    } finally {
      setIsLoading(false);
    }
  };

  const getWinner = () => {
    if (!tandem || !challengerRun || !opponentRun) return null;
    if (tandem.winner_id === user?.id) return 'you';
    if (tandem.winner_id) return 'opponent';
    return 'tie';
  };

  const getChallengerScore = () => {
    return challengerRun?.onlineScore?.overall || 0;
  };

  const getOpponentScore = () => {
    return opponentRun?.onlineScore?.overall || 0;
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

  // Determine if current user is the challenger (needed before early returns)
  const isChallenger = tandem?.challenger_id === user?.id;

  const challengerBreakdown = getScoreBreakdown(challengerRun);
  const opponentBreakdown = getScoreBreakdown(opponentRun);
  
  // Get breakdowns from user's perspective
  const yourBreakdown = isChallenger ? challengerBreakdown : opponentBreakdown;
  const opponentBreakdownValue = isChallenger ? opponentBreakdown : challengerBreakdown;

  const winner = getWinner();
  const challengerScore = getChallengerScore();
  const opponentScore = getOpponentScore();

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
          <Text style={[styles.loadingText, { color: colors.text }]}>Loading results...</Text>
        </View>
      </View>
    );
  }

  if (error || !tandem) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.errorContainer, { backgroundColor: colors.surface }]}>
          <XCircle size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.text }]}>{error || 'Tandem challenge not found'}</Text>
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

  const challengerName = tandem.challenger?.username || 'Challenger';
  const opponentName = tandem.opponent?.username || 'Opponent';
  const yourScore = isChallenger ? challengerScore : opponentScore;
  const opponentScoreValue = isChallenger ? opponentScore : challengerScore;
  const scoreDifference = Math.abs(yourScore - opponentScoreValue);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Winner Banner */}
        <View style={[
          styles.winnerBanner, 
          { 
            backgroundColor: winner === 'you' 
              ? (colors.success || '#10B981') + '20'
              : winner === 'opponent'
              ? colors.error + '20'
              : (colors.warning || '#F59E0B') + '20',
            borderColor: winner === 'you'
              ? colors.success || '#10B981'
              : winner === 'opponent'
              ? colors.error
              : colors.warning || '#F59E0B',
            borderWidth: 2,
          }
        ]}>
          {winner === 'you' && (
            <>
              <Trophy size={48} color={colors.success || '#10B981'} fill={colors.success || '#10B981'} />
              <Text style={[styles.winnerText, { color: colors.success || '#10B981' }]}>You Won! 🏆</Text>
              <Text style={[styles.winnerSubtext, { color: colors.textSecondary }]}>
                {yourScore} vs {opponentScoreValue}
              </Text>
              <Text style={[styles.scoreDifference, { color: colors.success || '#10B981' }]}>
                Won by {scoreDifference.toFixed(1)} points
              </Text>
            </>
          )}
          {winner === 'opponent' && (
            <>
              <XCircle size={48} color={colors.error} />
              <Text style={[styles.winnerText, { color: colors.error }]}>You Lost</Text>
              <Text style={[styles.winnerSubtext, { color: colors.textSecondary }]}>
                {yourScore} vs {opponentScoreValue}
              </Text>
              <Text style={[styles.scoreDifference, { color: colors.error }]}>
                Lost by {scoreDifference.toFixed(1)} points
              </Text>
            </>
          )}
          {winner === 'tie' && (
            <>
              <Users size={48} color={colors.warning || '#F59E0B'} />
              <Text style={[styles.winnerText, { color: colors.warning || '#F59E0B' }]}>Tie!</Text>
              <Text style={[styles.winnerSubtext, { color: colors.textSecondary }]}>
                Both scored {yourScore}
              </Text>
              <Text style={[styles.scoreDifference, { color: colors.warning || '#F59E0B' }]}>
                Equal scores
              </Text>
            </>
          )}
        </View>

        {/* Score Comparison */}
        <View style={[styles.comparisonCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.comparisonTitle, { color: colors.text }]}>Score Comparison</Text>
          
          <View style={styles.scoreRow}>
            <View style={styles.playerColumn}>
              <Text style={[styles.playerName, { color: colors.text }]}>
                You
              </Text>
              <Text style={[
                styles.scoreValue, 
                { 
                  color: winner === 'you' 
                    ? colors.success || '#10B981'
                    : winner === 'opponent'
                    ? colors.error
                    : colors.primary
                }
              ]}>
                {yourScore.toFixed(1)}
              </Text>
            </View>
            
            <View style={styles.vsContainer}>
              <Text style={[styles.vsText, { color: colors.textSecondary }]}>VS</Text>
            </View>
            
            <View style={styles.playerColumn}>
              <Text style={[styles.playerName, { color: colors.text }]}>
                {opponentName}
              </Text>
              <Text style={[
                styles.scoreValue,
                {
                  color: winner === 'opponent'
                    ? colors.success || '#10B981'
                    : winner === 'you'
                    ? colors.error
                    : colors.primary
                }
              ]}>
                {opponentScoreValue.toFixed(1)}
              </Text>
            </View>
          </View>
          
          {/* Score Difference */}
          <View style={[styles.differenceContainer, { backgroundColor: colors.background }]}>
            <Text style={[styles.differenceLabel, { color: colors.textSecondary }]}>Score Difference:</Text>
            <Text style={[
              styles.differenceValue,
              {
                color: winner === 'you'
                  ? colors.success || '#10B981'
                  : winner === 'opponent'
                  ? colors.error
                  : colors.warning || '#F59E0B'
              }
            ]}>
              {winner === 'tie' ? '0.0' : scoreDifference.toFixed(1)} points
            </Text>
          </View>
        </View>

        {/* Detailed Breakdown */}
        {yourBreakdown && opponentBreakdownValue && (
          <View style={[styles.breakdownCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.breakdownTitle, { color: colors.text }]}>Score Breakdown</Text>
            
            {/* Header Row */}
            <View style={styles.breakdownHeaderRow}>
              <View style={styles.breakdownLabel}>
                <Text style={[styles.breakdownText, { color: colors.textSecondary, fontSize: 12 }]}>Category</Text>
              </View>
              <View style={styles.breakdownScores}>
                <Text style={[styles.breakdownScore, { color: colors.textSecondary, fontSize: 12 }]}>You</Text>
                <Text style={[styles.breakdownScore, { color: colors.textSecondary, fontSize: 12 }]}>{opponentName}</Text>
              </View>
            </View>
            
            {/* Angle Score */}
            <View style={styles.breakdownRow}>
              <View style={styles.breakdownLabel}>
                <Gauge size={16} color={colors.primary} />
                <Text style={[styles.breakdownText, { color: colors.text }]}>Angle</Text>
              </View>
              <View style={styles.breakdownScores}>
                <Text style={[styles.breakdownScore, { color: colors.text }]}>
                  {yourBreakdown.angle.toFixed(1)}
                </Text>
                <Text style={[styles.breakdownScore, { color: colors.text }]}>
                  {opponentBreakdownValue.angle.toFixed(1)}
                </Text>
              </View>
            </View>

            {/* Line Score */}
            <View style={styles.breakdownRow}>
              <View style={styles.breakdownLabel}>
                <TrendingUp size={16} color={colors.primary} />
                <Text style={[styles.breakdownText, { color: colors.text }]}>Line</Text>
              </View>
              <View style={styles.breakdownScores}>
                <Text style={[styles.breakdownScore, { color: colors.text }]}>
                  {yourBreakdown.line.toFixed(1)}
                </Text>
                <Text style={[styles.breakdownScore, { color: colors.text }]}>
                  {opponentBreakdownValue.line.toFixed(1)}
                </Text>
              </View>
            </View>

            {/* Style Score */}
            <View style={styles.breakdownRow}>
              <View style={styles.breakdownLabel}>
                <Zap size={16} color={colors.primary} />
                <Text style={[styles.breakdownText, { color: colors.text }]}>Style</Text>
              </View>
              <View style={styles.breakdownScores}>
                <Text style={[styles.breakdownScore, { color: colors.text }]}>
                  {yourBreakdown.style.toFixed(1)}
                </Text>
                <Text style={[styles.breakdownScore, { color: colors.text }]}>
                  {opponentBreakdownValue.style.toFixed(1)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Run Details */}
        <View style={[styles.detailsCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.detailsTitle, { color: colors.text }]}>Run Details</Text>
          
          {challengerRun && (
            <View style={styles.runDetailRow}>
              <Text style={[styles.runDetailLabel, { color: colors.textSecondary }]}>
                {isChallenger ? 'Your' : challengerName}'s Run:
              </Text>
              <View style={styles.runDetailStats}>
                <View style={styles.runDetailStat}>
                  <Clock size={14} color={colors.textSecondary} />
                  <Text style={[styles.runDetailText, { color: colors.text }]}>
                    {challengerRun.duration.toFixed(1)}s
                  </Text>
                </View>
                {challengerRun.samples.length > 0 && (
                  <View style={styles.runDetailStat}>
                    <Gauge size={14} color={colors.textSecondary} />
                    <Text style={[styles.runDetailText, { color: colors.text }]}>
                      {msToMph(challengerRun.samples[0]?.speed || 0).toFixed(0)} mph
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={[styles.viewRunButton, { backgroundColor: colors.background }]}
                onPress={() => {
                  log.info('Navigating to challenger run detail', { runId: challengerRun.id });
                  router.push(`/run-detail?runId=${challengerRun.id}`);
                }}
              >
                <Text style={[styles.viewRunText, { color: colors.primary }]}>
                  {isChallenger ? 'View Your Run' : 'View Opponent Run'}
                </Text>
                <ArrowRight size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          )}

          {opponentRun && (
            <View style={styles.runDetailRow}>
              <Text style={[styles.runDetailLabel, { color: colors.textSecondary }]}>
                {!isChallenger ? 'Your' : opponentName}'s Run:
              </Text>
              <View style={styles.runDetailStats}>
                <View style={styles.runDetailStat}>
                  <Clock size={14} color={colors.textSecondary} />
                  <Text style={[styles.runDetailText, { color: colors.text }]}>
                    {opponentRun.duration.toFixed(1)}s
                  </Text>
                </View>
                {opponentRun.samples.length > 0 && (
                  <View style={styles.runDetailStat}>
                    <Gauge size={14} color={colors.textSecondary} />
                    <Text style={[styles.runDetailText, { color: colors.text }]}>
                      {msToMph(opponentRun.samples[0]?.speed || 0).toFixed(0)} mph
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={[styles.viewRunButton, { backgroundColor: colors.background }]}
                onPress={() => {
                  log.info('Navigating to opponent run detail', { runId: opponentRun.id });
                  router.push(`/run-detail?runId=${opponentRun.id}`);
                }}
              >
                <Text style={[styles.viewRunText, { color: colors.primary }]}>
                  {!isChallenger ? 'View Your Run' : 'View Opponent Run'}
                </Text>
                <ArrowRight size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={async () => {
              try {
                log.info('Creating new tandem challenge with same opponent', { opponentId: tandem.opponent_id });
                // Navigate to tandems screen to create new challenge
                router.push('/tandems');
                // Could pre-populate opponent if needed
              } catch (error: any) {
                log.error('Failed to create new challenge', error);
                Alert.alert('Error', 'Failed to create new challenge. Please try again.');
              }
            }}
          >
            <Users size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Challenge Again</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
            onPress={async () => {
              try {
                const shareText = `Tandem Challenge Result!\n\n` +
                  `${isChallenger ? 'I' : challengerName} vs ${!isChallenger ? 'I' : opponentName}\n` +
                  `Score: ${yourScore.toFixed(1)} vs ${opponentScoreValue.toFixed(1)}\n` +
                  (winner === 'you' ? '🏆 I Won!' : winner === 'opponent' ? '❌ I Lost' : '🤝 Tie!') +
                  `\n\nCheck out GHOSTLINE for drift challenges!`;
                
                await Share.share({
                  message: shareText,
                  title: 'Tandem Challenge Results',
                });
                log.info('Tandem results shared successfully');
              } catch (error: any) {
                log.error('Failed to share tandem results', error);
                Alert.alert('Share Error', error?.message || 'Failed to share results');
              }
            }}
          >
            <Share2 size={20} color={colors.text} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>Export</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }]}
            onPress={() => {
              log.info('Closing tandem results');
              router.back();
            }}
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
  winnerBanner: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
    marginBottom: 16,
  },
  winnerText: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 16,
  },
  winnerSubtext: {
    fontSize: 16,
    marginTop: 8,
  },
  scoreDifference: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  comparisonCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  comparisonTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  playerName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: '800',
  },
  vsContainer: {
    paddingHorizontal: 16,
  },
  vsText: {
    fontSize: 16,
    fontWeight: '700',
  },
  differenceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  differenceLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  differenceValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  breakdownCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  breakdownTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  breakdownHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  breakdownLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  breakdownText: {
    fontSize: 14,
    fontWeight: '600',
  },
  breakdownScores: {
    flexDirection: 'row',
    gap: 24,
  },
  breakdownScore: {
    fontSize: 14,
    fontWeight: '700',
    width: 40,
    textAlign: 'right',
  },
  detailsCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  detailsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  runDetailRow: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  runDetailLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  runDetailStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  runDetailStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  runDetailText: {
    fontSize: 14,
  },
  viewRunButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  viewRunText: {
    fontSize: 14,
    fontWeight: '600',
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

