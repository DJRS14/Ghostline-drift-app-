import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { 
  TrendingUp, 
  Trophy, 
  Medal,
  Users,
  Swords,
  User as UserIcon,
  Filter,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  getGlobalLeaderboard, 
  getBattleLeaderboard,
  getTandemLeaderboard,
  getTeamTandemLeaderboard,
  getUserLeaderboardRank,
  LeaderboardEntry,
} from '@/services/api';
import { useRouter } from 'expo-router';
import { getResponsivePadding } from '@/utils/responsive';
import { SkeletonCard } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';

type LeaderboardTab = 'global' | 'battle' | 'tandem';
type FilterType = 'all' | 'friends';
type TandemSection = 'individual' | 'team';

export default function LeaderboardsScreen() {
  const { theme, user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  const userRankRef = useRef<View>(null);
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [activeTab, setActiveTab] = useState<LeaderboardTab>('global');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [tandemSection, setTandemSection] = useState<TandemSection>('individual');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [teamTandemLeaderboard, setTeamTandemLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasScrolledToRank, setHasScrolledToRank] = useState(false);

  useEffect(() => {
    loadLeaderboard();
    loadUserRank();
  }, [activeTab, filterType, tandemSection]);

  // Auto-scroll to user rank when data loads
  useEffect(() => {
    const currentLeaderboard = activeTab === 'tandem' && tandemSection === 'team' 
      ? teamTandemLeaderboard 
      : leaderboard;
    
    // Check if user is in the leaderboard or has a rank
    const userInLeaderboard = user?.id && currentLeaderboard.some(entry => entry.user_id === user.id);
    const hasRank = userRank !== null && userRank > 0;
    
    if ((userInLeaderboard || hasRank) && currentLeaderboard.length > 0 && !hasScrolledToRank && !isLoading) {
      console.log('Auto-scroll triggered', {
        activeTab,
        tandemSection,
        userInLeaderboard,
        hasRank,
        userRank,
        leaderboardLength: currentLeaderboard.length,
        leaderboardType: activeTab === 'tandem' 
          ? (tandemSection === 'team' ? 'team_tandem' : 'tandem')
          : activeTab
      });
      
      setTimeout(() => {
        scrollToUserRank();
        setHasScrolledToRank(true);
      }, 1000); // Increased delay to ensure leaderboard is fully rendered
    }
  }, [userRank, leaderboard, teamTandemLeaderboard, activeTab, tandemSection, hasScrolledToRank, isLoading, user?.id]);

  const loadLeaderboard = async () => {
    try {
      setIsLoading(true);
      setHasScrolledToRank(false);
      let data: LeaderboardEntry[] = [];
      let teamData: LeaderboardEntry[] = [];

      const friendsOnly = filterType === 'friends';

      switch (activeTab) {
        case 'global':
          data = await getGlobalLeaderboard(100, friendsOnly);
          break;
        case 'battle':
          data = await getBattleLeaderboard(100, friendsOnly);
          break;
        case 'tandem':
          // Load both individual and team tandem
          data = await getTandemLeaderboard(100, friendsOnly);
          teamData = await getTeamTandemLeaderboard(100, friendsOnly);
          break;
      }

      setLeaderboard(data);
      setTeamTandemLeaderboard(teamData);
    } catch (error: any) {
      console.error('Failed to load leaderboard:', error);
      setLeaderboard([]);
      setTeamTandemLeaderboard([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserRank = async () => {
    try {
      // For tandem tab, use the appropriate section
      const leaderboardType = activeTab === 'tandem' 
        ? (tandemSection === 'individual' ? 'tandem' : 'team_tandem')
        : activeTab;
      
      console.log('Loading user rank', { 
        activeTab, 
        tandemSection, 
        leaderboardType 
      });
      
      const rank = await getUserLeaderboardRank(leaderboardType);
      
      console.log('User rank loaded', { 
        rank, 
        leaderboardType 
      });
      
      setUserRank(rank);
    } catch (error) {
      console.error('Failed to load user rank:', error);
      setUserRank(null);
    }
  };

  const scrollToUserRank = () => {
    if (!user?.id || !scrollViewRef.current) return;
    
    const currentLeaderboard = activeTab === 'tandem' && tandemSection === 'team' 
      ? teamTandemLeaderboard 
      : leaderboard;
    
    // Find user's entry in the leaderboard
    const userEntryIndex = currentLeaderboard.findIndex(entry => entry.user_id === user.id);
    
    if (userEntryIndex >= 0) {
      // User found in leaderboard - scroll to their entry
      const entryHeight = 80; // Approximate height per entry
      const scrollPosition = userEntryIndex * entryHeight;
      
      // Use a longer delay to ensure the list is fully rendered
      setTimeout(() => {
        if (scrollViewRef.current) {
          scrollViewRef.current.scrollTo({ 
            y: Math.max(0, scrollPosition - 150), 
            animated: true 
          });
          console.log('Scrolled to user rank', { 
            rank: currentLeaderboard[userEntryIndex].rank, 
            index: userEntryIndex,
            scrollPosition,
            leaderboardType: activeTab === 'tandem' 
              ? (tandemSection === 'team' ? 'team_tandem' : 'tandem')
              : activeTab
          });
        }
      }, 800); // Increased delay to ensure rendering
    } else if (userRank) {
      // User not in current leaderboard but has a rank - use rank-based calculation
      const entryHeight = 80;
      const scrollPosition = (userRank - 1) * entryHeight;
      
      setTimeout(() => {
        if (scrollViewRef.current) {
          scrollViewRef.current.scrollTo({ 
            y: Math.max(0, scrollPosition - 150), 
            animated: true 
          });
          console.log('Scrolled to user rank (fallback)', { 
            rank: userRank,
            scrollPosition,
            leaderboardType: activeTab === 'tandem' 
              ? (tandemSection === 'team' ? 'team_tandem' : 'tandem')
              : activeTab
          });
        }
      }, 800);
    }
  };

  const getMedalColor = (rank: number) => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    return colors.textSecondary;
  };

  const getScoreDisplay = (entry: LeaderboardEntry) => {
    if (activeTab === 'battle') {
      return `${entry.total_wins || entry.score} wins`;
    }
    if (activeTab === 'tandem' && tandemSection === 'team') {
      return entry.score.toLocaleString();
    }
    if (activeTab === 'tandem' && tandemSection === 'individual') {
      return `${entry.total_wins || entry.score} wins`;
    }
    return entry.score.toLocaleString();
  };

  const getDetailsDisplay = (entry: LeaderboardEntry) => {
    // Details are now shown inline in the entry, not as a separate detail line
    return entry.details;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Tabs */}
      <View style={[styles.tabContainer, { paddingHorizontal: padding }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            { backgroundColor: activeTab === 'global' ? colors.primary : colors.surface },
          ]}
          onPress={() => {
            setActiveTab('global');
            setHasScrolledToRank(false);
          }}
        >
          <Trophy size={20} color={activeTab === 'global' ? '#FFFFFF' : colors.text} strokeWidth={2} />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'global' ? '#FFFFFF' : colors.text },
          ]}>
            Global
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            { backgroundColor: activeTab === 'battle' ? colors.primary : colors.surface },
          ]}
          onPress={() => {
            setActiveTab('battle');
            setHasScrolledToRank(false);
          }}
        >
          <Swords size={20} color={activeTab === 'battle' ? '#FFFFFF' : colors.text} strokeWidth={2} />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'battle' ? '#FFFFFF' : colors.text },
          ]}>
            Battle
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            { backgroundColor: activeTab === 'tandem' ? colors.primary : colors.surface },
          ]}
          onPress={() => {
            setActiveTab('tandem');
            setTandemSection('individual'); // Reset to individual when switching to tandem tab
            setHasScrolledToRank(false);
          }}
        >
          <Users size={20} color={activeTab === 'tandem' ? '#FFFFFF' : colors.text} strokeWidth={2} />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'tandem' ? '#FFFFFF' : colors.text },
          ]}>
            Tandem
          </Text>
        </TouchableOpacity>
      </View>

      {/* Not Yet Ranked Display */}
      {userRank === null && (
        <View style={[styles.notRankedCard, { backgroundColor: colors.surface, marginHorizontal: padding }]}>
          <Text style={[styles.notRankedText, { color: colors.text }]}>
            Your rank: Not yet ranked
          </Text>
        </View>
      )}

      {/* Tandem Section Selector (only for tandem tab) */}
      {activeTab === 'tandem' && (
        <View style={[styles.tandemSectionContainer, { paddingHorizontal: padding }]}>
          <TouchableOpacity
            style={[
              styles.tandemSectionButton,
              { backgroundColor: tandemSection === 'individual' ? colors.primary : colors.surface }
            ]}
            onPress={() => {
              setTandemSection('individual');
              setHasScrolledToRank(false);
              // Reload rank for individual tandem
              setTimeout(() => {
                loadUserRank();
              }, 100);
            }}
          >
            <Text style={[styles.tandemSectionText, { color: tandemSection === 'individual' ? '#FFFFFF' : colors.text }]}>
              Tandem (Individual)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tandemSectionButton,
              { backgroundColor: tandemSection === 'team' ? colors.primary : colors.surface }
            ]}
            onPress={() => {
              setTandemSection('team');
              setHasScrolledToRank(false);
              // Reload rank for team tandem
              setTimeout(() => {
                loadUserRank();
              }, 100);
            }}
          >
            <Text style={[styles.tandemSectionText, { color: tandemSection === 'team' ? '#FFFFFF' : colors.text }]}>
              Team Tandem
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Friends/All Filter - Under each section */}
      <View style={[styles.filterContainer, { paddingHorizontal: padding }]}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: filterType === 'all' ? colors.primary : colors.surface }
          ]}
          onPress={() => setFilterType('all')}
        >
          <Text style={[styles.filterText, { color: filterType === 'all' ? '#FFFFFF' : colors.text }]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: filterType === 'friends' ? colors.primary : colors.surface }
          ]}
          onPress={() => setFilterType('friends')}
        >
          <Filter size={16} color={filterType === 'friends' ? '#FFFFFF' : colors.text} />
          <Text style={[styles.filterText, { color: filterType === 'friends' ? '#FFFFFF' : colors.text }]}>
            Friends
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              loadLeaderboard();
              loadUserRank();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
            {[1, 2, 3, 4, 5].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ) : leaderboard.length === 0 ? (
          <EmptyState
            icon={<Trophy size={64} color={colors.textSecondary} strokeWidth={1.5} />}
            title="No entries yet"
            message="Be the first to get on the leaderboard! Complete a drift run to see your score here."
            actionLabel="Start a Run"
            onAction={() => router.push('/scoring')}
          />
        ) : (
          <>
            {/* Render appropriate leaderboard based on tab and section */}
            {(activeTab === 'tandem' && tandemSection === 'team' ? teamTandemLeaderboard : leaderboard).map((entry, index) => {
              const isUserEntry = entry.user_id === user?.id;
              const isTeamTandem = activeTab === 'tandem' && tandemSection === 'team';
              
              return (
                <View
                  key={`${entry.rank}-${entry.user_id || index}-${isTeamTandem ? 'team' : 'ind'}`}
                  ref={isUserEntry ? userRankRef : null}
                  onLayout={isUserEntry ? () => {
                    // When user's entry is laid out, ensure we scroll to it if needed
                    if (!hasScrolledToRank && (userRank || user?.id) && scrollViewRef.current) {
                      setTimeout(() => {
                        scrollToUserRank();
                        setHasScrolledToRank(true);
                      }, 300);
                    }
                  } : undefined}
                  style={[
                    styles.leaderboardEntry,
                    { 
                      backgroundColor: isUserEntry ? colors.primary : colors.surface,
                      borderLeftColor: entry.rank <= 3 ? getMedalColor(entry.rank) : (isUserEntry ? '#FFFFFF' : colors.border),
                      borderLeftWidth: isUserEntry ? 4 : (entry.rank <= 3 ? 4 : 1),
                    },
                  ]}
                >
                  <View style={styles.rankContainer}>
                    {entry.rank <= 3 ? (
                      <Medal 
                        size={28} 
                        color={getMedalColor(entry.rank)} 
                        fill={getMedalColor(entry.rank)} 
                        strokeWidth={0} 
                      />
                    ) : (
                      <Text style={[
                        styles.rank, 
                        { color: isUserEntry ? '#FFFFFF' : colors.textSecondary }
                      ]}>
                        #{entry.rank}
                      </Text>
                    )}
                  </View>

                  {/* Profile Picture - Show for battle, tandem individual, but not team tandem */}
                  {!isTeamTandem && (
                    <View style={[styles.avatar, { backgroundColor: isUserEntry ? '#FFFFFF' : colors.primary }]}>
                      {entry.profile_picture ? (
                        <Image
                          source={{ uri: entry.profile_picture }}
                          style={styles.avatarImage}
                        />
                      ) : (
                        <UserIcon 
                          size={20} 
                          color={isUserEntry ? colors.primary : '#FFFFFF'} 
                        />
                      )}
                    </View>
                  )}

                  <View style={styles.entryContent}>
                    {/* Battle Display: Profile pic, username, total wins, win rate */}
                    {activeTab === 'battle' && (
                      <>
                        <Text style={[
                          styles.username, 
                          { color: isUserEntry ? '#FFFFFF' : colors.text }
                        ]}>
                          {entry.username}
                        </Text>
                        <View style={styles.statsRow}>
                          <Text style={[
                            styles.details, 
                            { color: isUserEntry ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {entry.total_wins || 0} wins
                          </Text>
                          <Text style={[
                            styles.details, 
                            { color: isUserEntry ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {entry.win_rate?.toFixed(0) || 0}% win rate
                          </Text>
                        </View>
                      </>
                    )}

                    {/* Tandem Individual Display: Profile pic, username, total wins, win rate */}
                    {activeTab === 'tandem' && tandemSection === 'individual' && (
                      <>
                        <Text style={[
                          styles.username, 
                          { color: isUserEntry ? '#FFFFFF' : colors.text }
                        ]}>
                          {entry.username}
                        </Text>
                        <View style={styles.statsRow}>
                          <Text style={[
                            styles.details, 
                            { color: isUserEntry ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {entry.total_wins || 0} tandem wins
                          </Text>
                          {entry.win_rate !== undefined && (
                            <Text style={[
                              styles.details, 
                              { color: isUserEntry ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                            ]}>
                              {entry.win_rate.toFixed(0)}% win rate
                            </Text>
                          )}
                        </View>
                      </>
                    )}

                    {/* Team Tandem Display: Team name (left), score (right), member count (below) */}
                    {isTeamTandem && (
                      <>
                        <View style={styles.teamNameRow}>
                          <Text style={[
                            styles.username, 
                            { color: isUserEntry ? '#FFFFFF' : colors.text }
                          ]}>
                            {entry.username || entry.details || 'Team'}
                          </Text>
                        </View>
                        {entry.team_members && (
                          <Text style={[
                            styles.details, 
                            { color: isUserEntry ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {entry.team_members} members
                          </Text>
                        )}
                      </>
                    )}

                    {/* Global Display */}
                    {activeTab === 'global' && (
                      <>
                        <Text style={[
                          styles.username, 
                          { color: isUserEntry ? '#FFFFFF' : colors.text }
                        ]}>
                          {entry.username}
                        </Text>
                        {getDetailsDisplay(entry) && (
                          <Text style={[
                            styles.details, 
                            { color: isUserEntry ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {getDetailsDisplay(entry)}
                          </Text>
                        )}
                      </>
                    )}
                  </View>

                  <Text style={[
                    styles.score, 
                    { color: isUserEntry ? '#FFFFFF' : colors.primary }
                  ]}>
                    {getScoreDisplay(entry)}
                  </Text>
                </View>
              );
            })}

            {/* User Rank Display (if ranked) */}
            {userRank !== null && (
              <View 
                ref={userRankRef}
                style={[styles.yourRank, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.yourRankText}>Your Rank: #{userRank}</Text>
                <Text style={styles.yourRankSubtext}>
                  {activeTab === 'global' && 'Keep drifting to improve your rank!'}
                  {activeTab === 'battle' && 'Win more battles to climb higher!'}
                  {activeTab === 'tandem' && tandemSection === 'individual' && 'More tandem wins = higher rank!'}
                  {activeTab === 'tandem' && tandemSection === 'team' && 'Team up for higher scores!'}
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 8,
    padding: 16,
    paddingBottom: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  notRankedCard: {
    padding: 12,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    alignItems: 'center',
  },
  notRankedText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tandemSectionContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  tandemSectionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  tandemSectionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  teamNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  leaderboardEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
  },
  rankContainer: {
    width: 40,
    alignItems: 'center',
  },
  rank: {
    fontSize: 16,
    fontWeight: '700',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  entryContent: {
    flex: 1,
    marginLeft: 12,
  },
  username: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  details: {
    fontSize: 12,
  },
  score: {
    fontSize: 18,
    fontWeight: '800',
  },
  yourRank: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  yourRankText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  yourRankSubtext: {
    color: '#FFFFFF',
    fontSize: 13,
    opacity: 0.9,
  },
});
