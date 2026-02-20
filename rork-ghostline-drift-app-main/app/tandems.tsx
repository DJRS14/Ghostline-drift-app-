import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  useWindowDimensions,
  TextInput,
  ActivityIndicator,
  Share,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { 
  Users,
  X,
  Search,
  MapPin,
  Clock,
  Trophy,
  UserPlus,
  Filter,
  Share2,
  Grid,
  CheckCircle,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  getTandemChallenges, 
  createTandemChallenge, 
  getFriends, 
  acceptTandemChallenge, 
  denyTandemChallenge,
  searchDrivers,
  getUserTandemWinRate,
  getUnviewedTandemResults,
  markTandemResultsViewed,
  sendFriendRequest,
} from '@/services/api';
import { Layout, searchLayouts } from '@/services/layoutStorage';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import { SkeletonCard } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';

const log = createLogger('Tandems');

interface TandemChallenge {
  id: string;
  challenger_id: string;
  opponent_id: string;
  status: 'pending' | 'accepted' | 'completed' | 'expired';
  challenger_run_id?: string;
  opponent_run_id?: string;
  winner_id?: string;
  track_id?: string;
  expires_at: string;
  created_at: string;
  challenger?: { username: string; profile_picture?: string };
  opponent?: { username: string; profile_picture?: string };
}

export default function TandemsScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [tandems, setTandems] = useState<TandemChallenge[]>([]);
  const [selectedLayout, setSelectedLayout] = useState<Layout | null>(null);
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'friends' | 'event'>('all');
  const [layoutSearchQuery, setLayoutSearchQuery] = useState('');
  const [availableLayouts, setAvailableLayouts] = useState<Layout[]>([]);
  const [isLoadingLayouts, setIsLoadingLayouts] = useState(false);
  const [selectedOpponent, setSelectedOpponent] = useState<any>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);
  const [userWinRate, setUserWinRate] = useState<number | null>(null);
  const [showTandemResultsModal, setShowTandemResultsModal] = useState(false);
  const [tandemResult, setTandemResult] = useState<any>(null);
  const [showPositionModal, setShowPositionModal] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<'lead' | 'chase' | null>(null);
  const [pendingTandemId, setPendingTandemId] = useState<string | null>(null);
  const [showGridCheckIn, setShowGridCheckIn] = useState(false);
  const [isCheckedIn, setIsCheckedIn] = useState(false);

  useEffect(() => {
    loadTandems();
    loadFriends();
    loadUserWinRate();
    checkForTandemResults();
  }, []);

  const checkForTandemResults = async () => {
    try {
      log.info('Checking for tandem results');
      const results = await getUnviewedTandemResults();
      if (results.length > 0) {
        setTandemResult(results[0]);
        setShowTandemResultsModal(true);
        log.info('Tandem results found', { count: results.length });
      }
    } catch (error: any) {
      log.error('Failed to check for tandem results', error);
      // Don't show error to user for this - it's a background check
    }
  };

  const loadUserWinRate = async () => {
    if (!user?.id) return;
    try {
      const winRate = await getUserTandemWinRate(user.id);
      setUserWinRate(winRate);
    } catch (error: any) {
      log.error('Failed to load tandem win rate', error);
    }
  };

  // Refresh tandems when returning to screen
  useFocusEffect(
    React.useCallback(() => {
      loadTandems();
    }, [])
  );

  const [isLoadingTandems, setIsLoadingTandems] = useState(true);
  const [tandemsError, setTandemsError] = useState<string | null>(null);

  const loadTandems = async () => {
    try {
      setIsLoadingTandems(true);
      setTandemsError(null);
      log.info('Loading tandem challenges');
      const data = await getTandemChallenges();
      setTandems(data);
      log.info('Tandem challenges loaded', { count: data.length });
    } catch (error: any) {
      log.error('Failed to load tandem challenges', error);
      setTandemsError(error.message || 'Failed to load tandem challenges');
      setTandems([]);
    } finally {
      setIsLoadingTandems(false);
    }
  };

  const loadFriends = async () => {
    try {
      const data = await getFriends();
      // getFriends returns UserProfile[], not Friend objects with status
      // Filter is not needed as getFriends already returns accepted friends
      setFriends(data);
    } catch (error: any) {
      log.error('Failed to load friends', error);
    }
  };

  const [isCreatingTandem, setIsCreatingTandem] = useState(false);
  const [processingTandemId, setProcessingTandemId] = useState<string | null>(null);

  const handleCreateTandem = async () => {
    if (!selectedOpponent) {
      Alert.alert('Select Opponent', 'Please select an opponent first.');
      return;
    }

    if (!selectedLayout) {
      Alert.alert('Select Layout', 'Please select a layout for the tandem challenge.');
      setShowLayoutModal(true);
      return;
    }

    setIsCreatingTandem(true);
    try {
      log.info('Creating tandem challenge', { 
        opponent: selectedOpponent.username, 
        opponentId: selectedOpponent.id,
        layout: selectedLayout.name,
        layoutId: selectedLayout.id 
      });
      const tandemId = await createTandemChallenge(selectedOpponent.username, selectedLayout.id);
      log.info('Tandem challenge created successfully', { tandemId });
      
      // Clear state
      setShowSearchModal(false);
      setShowLayoutModal(false);
      setSelectedOpponent(null);
      setSelectedLayout(null);
      setSearchQuery('');
      setSearchResults([]);
      setLayoutSearchQuery('');
      
      // Reload tandems to show the new challenge
      await loadTandems();
      
      Alert.alert(
        'Challenge Sent!',
        `Tandem challenge sent to ${selectedOpponent.username}. They have 24 hours to accept.`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      log.error('Failed to create tandem challenge', error);
      Alert.alert(
        'Error', 
        error?.message || 'Failed to create tandem challenge. Please try again.'
      );
    } finally {
      setIsCreatingTandem(false);
    }
  };

  const handleAcceptTandem = async (tandemId: string) => {
    setProcessingTandemId(tandemId);
    try {
      log.info('Accepting tandem challenge', { tandemId });
      await acceptTandemChallenge(tandemId);
      setPendingTandemId(tandemId);
      setShowPositionModal(true);
      loadTandems();
    } catch (error: any) {
      log.error('Failed to accept tandem challenge', error);
      Alert.alert('Error', error.message || 'Failed to accept tandem challenge. Please try again.');
      setProcessingTandemId(null);
    }
  };

  const handlePositionSelect = (position: 'lead' | 'chase') => {
    setSelectedPosition(position);
    setShowPositionModal(false);
    setShowGridCheckIn(true);
  };

  const handleGridCheckIn = async () => {
    if (!pendingTandemId || !selectedPosition) return;
    
    setIsCheckedIn(true);
    log.info('Grid check-in complete', { tandemId: pendingTandemId, position: selectedPosition });
    
    // Auto-calibrate after check-in
    Alert.alert(
      'Checked In!',
      `You are ${selectedPosition === 'lead' ? 'LEAD' : 'CHASE'}. Calibrating sensors...`,
      [
        {
          text: 'Start Run',
          onPress: () => {
            setShowGridCheckIn(false);
            setIsCheckedIn(false);
            // Navigate to scoring screen with tandemId and position
            router.push(`/scoring?tandemId=${pendingTandemId}&position=${selectedPosition}`);
            setPendingTandemId(null);
            setSelectedPosition(null);
            setProcessingTandemId(null);
          },
        },
      ]
    );
  };

  const handleDenyTandem = async (tandemId: string) => {
    Alert.alert(
      'Deny Challenge?',
      'Are you sure you want to deny this tandem challenge?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deny',
          style: 'destructive',
          onPress: async () => {
            setProcessingTandemId(tandemId);
            try {
              log.info('Denying tandem challenge', { tandemId });
              await denyTandemChallenge(tandemId);
              loadTandems();
            } catch (error: any) {
              log.error('Failed to deny tandem challenge', error);
              Alert.alert('Error', error.message || 'Failed to deny tandem challenge.');
            } finally {
              setProcessingTandemId(null);
            }
          },
        },
      ]
    );
  };

  const handleSearchDrivers = async (query: string) => {
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearchingDrivers(true);
    try {
      log.info('Searching drivers for tandem', { query });
      const results = await searchDrivers(query);
      setSearchResults(results);
      log.info('Driver search completed', { query, count: results.length });
      
      // Load win rates for search results
      for (const result of results) {
        try {
          const winRate = await getUserTandemWinRate(result.id);
          // Store win rate in result object for display
          (result as any).tandemWinRate = winRate;
        } catch (error: any) {
          log.warn(`Failed to load win rate for ${result.username}`, error);
          // Continue with other results
        }
      }
    } catch (error: any) {
      log.error('Failed to search drivers', error);
      Alert.alert('Search Error', error?.message || 'Failed to search drivers. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearchingDrivers(false);
    }
  };

  const loadLayouts = async () => {
    setIsLoadingLayouts(true);
    try {
      const layouts = await searchLayouts(layoutSearchQuery, user?.current_event_id);
      setAvailableLayouts(layouts);
      log.info('Layouts loaded', { count: layouts.length });
    } catch (error: any) {
      log.error('Failed to load layouts', error);
      Alert.alert('Error', 'Failed to load layouts. Please try again.');
    } finally {
      setIsLoadingLayouts(false);
    }
  };

  useEffect(() => {
    if (showLayoutModal) {
      loadLayouts();
    }
  }, [showLayoutModal]);

  useEffect(() => {
    if (showLayoutModal) {
      const timeoutId = setTimeout(() => {
        loadLayouts();
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [layoutSearchQuery, showLayoutModal]);

  const getFilteredTandems = () => {
    let filtered = tandems;

    if (filterType === 'friends') {
      const friendIds = new Set(friends.map(f => f.friend_id || f.id));
      filtered = filtered.filter(t => 
        friendIds.has(t.challenger_id) || friendIds.has(t.opponent_id)
      );
    }

    return filtered;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return colors.warning;
      case 'accepted':
        return colors.primary;
      case 'completed':
        return '#4CAF50';
      case 'expired':
        return colors.textSecondary;
      default:
        return colors.textSecondary;
    }
  };

  const getStatusText = (tandem: TandemChallenge) => {
    if (tandem.status === 'completed') {
      if (tandem.winner_id === user?.id) {
        return 'You Won! 🏆';
      } else if (tandem.winner_id) {
        return 'You Lost';
      } else {
        return 'Tie';
      }
    }
    if (tandem.status === 'pending' && tandem.opponent_id === user?.id) {
      return 'Pending Your Response';
    }
    if (tandem.status === 'accepted') {
      return 'Accepted - Complete Your Run';
    }
    return tandem.status.charAt(0).toUpperCase() + tandem.status.slice(1);
  };

  const filteredTandems = getFilteredTandems();
  const pendingTandems = filteredTandems.filter(t => t.status === 'pending' && t.opponent_id === user?.id);
  const activeTandems = filteredTandems.filter(t => t.status === 'accepted');
  const completedTandems = filteredTandems.filter(t => t.status === 'completed');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingHorizontal: padding, paddingTop: insets.top + padding }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Tandem Challenges</Text>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: colors.primary }]}
          onPress={() => {
            setShowSearchModal(true);
            setSearchQuery('');
            setSearchResults([]);
          }}
        >
          <UserPlus size={20} color="#FFFFFF" />
          <Text style={styles.createButtonText}>Create Challenge</Text>
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={[styles.filterContainer, { paddingHorizontal: padding }]}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: filterType === 'all' ? colors.primary : colors.surface }
          ]}
          onPress={() => setFilterType('all')}
        >
          <Text style={[
            styles.filterText,
            { color: filterType === 'all' ? '#FFFFFF' : colors.text }
          ]}>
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
          <Text style={[
            styles.filterText,
            { color: filterType === 'friends' ? '#FFFFFF' : colors.text }
          ]}>
            Friends
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingTandems}
            onRefresh={loadTandems}
            tintColor={colors.primary}
          />
        }
      >
        {isLoadingTandems ? (
          <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ) : tandemsError ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyText, { color: colors.error }]}>{tandemsError}</Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={loadTandems}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredTandems.length === 0 ? (
          <EmptyState
            icon={<Users size={64} color={colors.textSecondary} strokeWidth={1.5} />}
            title="No Tandem Challenges"
            message="Create a challenge to compete head-to-head with another driver! Select a layout and find an opponent."
            actionLabel="Create Challenge"
            onAction={() => setShowSearchModal(true)}
          />
        ) : (
          <>
            {/* Pending Challenges */}
            {pendingTandems.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Pending ({pendingTandems.length})
                </Text>
                {pendingTandems.map((tandem) => (
                  <TouchableOpacity
                    key={tandem.id}
                    style={[styles.tandemCard, { backgroundColor: colors.surface }]}
                    onPress={() => {
                      if (tandem.status === 'completed') {
                        log.info('Opening tandem results', { tandemId: tandem.id });
                        router.push(`/tandem-results?tandemId=${tandem.id}`);
                      } else if (tandem.status === 'accepted') {
                        router.push(`/scoring?tandemId=${tandem.id}`);
                      }
                    }}
                  >
                    <View style={styles.tandemHeader}>
                      <View style={styles.tandemUsers}>
                        <Text style={[styles.tandemUser, { color: colors.text }]}>
                          {tandem.challenger?.username || 'Unknown'}
                        </Text>
                        <Text style={[styles.vsText, { color: colors.textSecondary }]}>vs</Text>
                        <Text style={[styles.tandemUser, { color: colors.text }]}>
                          {tandem.opponent?.username || 'Unknown'}
                        </Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(tandem.status) }]}>
                        <Text style={styles.statusText}>{getStatusText(tandem)}</Text>
                      </View>
                    </View>
                    {tandem.track_id && (
                      <View style={styles.tandemInfo}>
                        <MapPin size={14} color={colors.textSecondary} />
                        <Text style={[styles.tandemInfoText, { color: colors.textSecondary }]}>
                          Layout selected
                        </Text>
                      </View>
                    )}
                    {tandem.status === 'pending' && tandem.opponent_id === user?.id && (
                      <View style={styles.tandemActions}>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.primary }]}
                          onPress={() => handleAcceptTandem(tandem.id)}
                        >
                          <Text style={styles.actionButtonText}>Accept</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.error }]}
                          onPress={() => handleDenyTandem(tandem.id)}
                        >
                          <Text style={styles.actionButtonText}>Deny</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    {tandem.status === 'completed' && (
                      <Text style={[styles.tapToView, { color: colors.primary }]}>
                        Tap to view results →
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Active Challenges */}
            {activeTandems.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Active ({activeTandems.length})
                </Text>
                {activeTandems.map((tandem) => (
                  <TouchableOpacity
                    key={tandem.id}
                    style={[styles.tandemCard, { backgroundColor: colors.surface }]}
                    onPress={() => {
                      if (tandem.status === 'completed') {
                        router.push(`/tandem-results?tandemId=${tandem.id}`);
                      } else {
                        router.push(`/scoring?tandemId=${tandem.id}`);
                      }
                    }}
                  >
                    <View style={styles.tandemHeader}>
                      <View style={styles.tandemUsers}>
                        <Text style={[styles.tandemUser, { color: colors.text }]}>
                          {tandem.challenger?.username || 'Unknown'}
                        </Text>
                        <Text style={[styles.vsText, { color: colors.textSecondary }]}>vs</Text>
                        <Text style={[styles.tandemUser, { color: colors.text }]}>
                          {tandem.opponent?.username || 'Unknown'}
                        </Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(tandem.status) }]}>
                        <Text style={styles.statusText}>{getStatusText(tandem)}</Text>
                      </View>
                    </View>
                    <Text style={[styles.tapToComplete, { color: colors.primary }]}>
                      Tap to complete your run →
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Completed Challenges */}
            {completedTandems.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Completed ({completedTandems.length})
                </Text>
                {completedTandems.map((tandem) => (
                  <TouchableOpacity
                    key={tandem.id}
                    style={[styles.tandemCard, { backgroundColor: colors.surface }]}
                    onPress={() => router.push(`/tandem-results?tandemId=${tandem.id}`)}
                  >
                    <View style={styles.tandemHeader}>
                      <View style={styles.tandemUsers}>
                        <Text style={[styles.tandemUser, { color: colors.text }]}>
                          {tandem.challenger?.username || 'Unknown'}
                        </Text>
                        <Text style={[styles.vsText, { color: colors.textSecondary }]}>vs</Text>
                        <Text style={[styles.tandemUser, { color: colors.text }]}>
                          {tandem.opponent?.username || 'Unknown'}
                        </Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(tandem.status) }]}>
                        <Trophy size={16} color="#FFFFFF" />
                        <Text style={styles.statusText}>{getStatusText(tandem)}</Text>
                      </View>
                    </View>
                    <Text style={[styles.tapToView, { color: colors.primary }]}>
                      Tap to view results →
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Search Modal */}
      <Modal
        visible={showSearchModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSearchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Opponent</Text>
              <TouchableOpacity onPress={() => setShowSearchModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.searchInput, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Search drivers..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                handleSearchDrivers(text);
              }}
            />

            <ScrollView style={styles.searchResults} showsVerticalScrollIndicator={true}>
              {isSearchingDrivers ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Searching drivers...</Text>
                </View>
              ) : searchResults.length === 0 && searchQuery.length >= 2 ? (
                <View style={styles.emptyContainer}>
                  <Users size={48} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No drivers found</Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    Try a different search term or add them as a friend first
                  </Text>
                </View>
              ) : searchResults.length === 0 && searchQuery.length < 2 ? (
                <>
                  <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 12 }]}>Friends</Text>
                  {friends.length === 0 ? (
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No friends yet</Text>
                  ) : (
                    friends.map((friend) => {
                      const friendId = friend.friend_id || friend.id;
                      const friendUsername = friend.username || friend.friend?.username;
                      return (
                        <TouchableOpacity
                          key={friendId}
                          style={[styles.userItem, { backgroundColor: colors.background }]}
                          onPress={() => {
                            setSelectedOpponent({ id: friendId, username: friendUsername });
                            setShowSearchModal(false);
                            setShowLayoutModal(true);
                            log.info('Opponent selected for tandem', { username: friendUsername });
                          }}
                        >
                          <View style={styles.userInfo}>
                            <Text style={[styles.userName, { color: colors.text }]}>
                              {friendUsername}
                            </Text>
                            {friend.car_make && friend.car_model && (
                              <Text style={[styles.userCar, { color: colors.textSecondary }]}>
                                {friend.car_make} {friend.car_model}
                              </Text>
                            )}
                          </View>
                          <Users size={20} color={colors.primary} />
                        </TouchableOpacity>
                      );
                    })
                  )}
                </>
              ) : (
                searchResults.map((driver) => {
                  const isFriend = friends.some(f => (f.friend_id || f.id) === driver.id);
                  const winRate = (driver as any).tandemWinRate || 0;
                  return (
                    <TouchableOpacity
                      key={driver.id}
                      style={[styles.userItem, { backgroundColor: colors.background }]}
                      onPress={() => {
                        if (!isFriend) {
                          Alert.alert(
                            'Add Friend First',
                            'You need to add this driver as a friend before challenging them to a tandem.',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              { 
                                text: 'Add Friend', 
                                onPress: async () => {
                                  try {
                                    await sendFriendRequest(driver.username);
                                    Alert.alert('Friend Request Sent', `Friend request sent to ${driver.username}`);
                                    loadFriends();
                                  } catch (error: any) {
                                    Alert.alert('Error', error?.message || 'Failed to send friend request');
                                  }
                                }
                              }
                            ]
                          );
                        } else {
                          setSelectedOpponent(driver);
                          setShowSearchModal(false);
                          setShowLayoutModal(true);
                          log.info('Opponent selected for tandem', { username: driver.username });
                        }
                      }}
                    >
                      <View style={styles.userInfo}>
                        <Text style={[styles.userName, { color: colors.text }]}>{driver.username}</Text>
                        {driver.car_make && driver.car_model && (
                          <Text style={[styles.userCar, { color: colors.textSecondary }]}>
                            {driver.car_make} {driver.car_model}
                          </Text>
                        )}
                        {winRate > 0 && (
                          <Text style={[styles.userWinRate, { color: colors.primary }]}>
                            Tandem Win Rate: {winRate}%
                          </Text>
                        )}
                        {!isFriend && (
                          <Text style={[styles.userCar, { color: colors.textSecondary, fontStyle: 'italic' }]}>
                            Not a friend - tap to add
                          </Text>
                        )}
                      </View>
                      {isFriend ? (
                        <Users size={20} color={colors.primary} />
                      ) : (
                        <UserPlus size={20} color={colors.textSecondary} />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Layout Selection Modal */}
      <Modal
        visible={showLayoutModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLayoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Layout</Text>
              <TouchableOpacity onPress={() => setShowLayoutModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedOpponent && (
              <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
                Challenging {selectedOpponent.username}
              </Text>
            )}

            <TextInput
              style={[styles.searchInput, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Search layouts..."
              placeholderTextColor={colors.textSecondary}
              value={layoutSearchQuery}
              onChangeText={setLayoutSearchQuery}
            />

            <ScrollView style={styles.searchResults}>
              {isLoadingLayouts ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading layouts...</Text>
                </View>
              ) : availableLayouts.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <MapPin size={48} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    {layoutSearchQuery ? 'No layouts found' : 'No layouts available'}
                  </Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    Create a layout using Site Lap
                  </Text>
                </View>
              ) : (
                <>
                  {/* Create Layout Button */}
                  <TouchableOpacity
                    style={[styles.layoutItem, { backgroundColor: colors.primary, marginBottom: 12 }]}
                    onPress={() => {
                      setShowLayoutModal(false);
                      router.push('/sitelap');
                    }}
                  >
                    <MapPin size={24} color="#FFFFFF" />
                    <Text style={[styles.layoutName, { color: '#FFFFFF', fontWeight: '700' }]}>
                      Create New Layout
                    </Text>
                  </TouchableOpacity>
                  
                  {availableLayouts.map((layout) => (
                    <TouchableOpacity
                      key={layout.id}
                      style={[
                        styles.layoutItem,
                        { 
                          backgroundColor: selectedLayout?.id === layout.id ? colors.primary : colors.background,
                          borderColor: selectedLayout?.id === layout.id ? colors.primary : colors.border,
                          borderWidth: selectedLayout?.id === layout.id ? 2 : 1,
                          opacity: isCreatingTandem ? 0.5 : 1,
                        }
                      ]}
                      onPress={() => {
                        if (isCreatingTandem) return;
                        setSelectedLayout(layout);
                        log.info('Layout selected for tandem', { layoutId: layout.id, name: layout.name });
                        // Create challenge after a brief delay to show selection
                        setTimeout(() => {
                          handleCreateTandem();
                        }, 200);
                      }}
                      disabled={isCreatingTandem}
                    >
                      <MapPin size={20} color={selectedLayout?.id === layout.id ? '#FFFFFF' : colors.primary} />
                      <View style={styles.layoutItemInfo}>
                        <Text style={[
                          styles.layoutName,
                          { color: selectedLayout?.id === layout.id ? '#FFFFFF' : colors.text }
                        ]}>
                          {layout.name}
                        </Text>
                        {layout.eventName && (
                          <Text style={[
                            styles.layoutEvent,
                            { color: selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {layout.eventName}
                          </Text>
                        )}
                        {layout.likes !== undefined && layout.likes > 0 && (
                          <Text style={[
                            styles.layoutLikes,
                            { color: selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary }
                          ]}>
                            {layout.likes} likes
                          </Text>
                        )}
                      </View>
                      {selectedLayout?.id === layout.id && (
                        <View style={styles.selectedIndicator}>
                          <Text style={styles.selectedIndicatorText}>✓</Text>
                        </View>
                      )}
                      {isCreatingTandem && selectedLayout?.id === layout.id && (
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginLeft: 8 }} />
                      )}
                    </TouchableOpacity>
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Position Selection Modal */}
      <Modal
        visible={showPositionModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowPositionModal(false);
          setPendingTandemId(null);
          setProcessingTandemId(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Position</Text>
              <TouchableOpacity onPress={() => {
                setShowPositionModal(false);
                setPendingTandemId(null);
                setProcessingTandemId(null);
              }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
              Choose your position for this tandem run:
            </Text>
            
            <TouchableOpacity
              style={[styles.positionButton, { backgroundColor: colors.primary }]}
              onPress={() => handlePositionSelect('lead')}
            >
              <Text style={styles.positionButtonText}>LEAD</Text>
              <Text style={[styles.positionDescription, { color: '#FFFFFF' }]}>
                You go first, set the line
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.positionButton, { backgroundColor: colors.secondary }]}
              onPress={() => handlePositionSelect('chase')}
            >
              <Text style={[styles.positionButtonText, { color: colors.text }]}>CHASE</Text>
              <Text style={[styles.positionDescription, { color: colors.textSecondary }]}>
                Follow the lead driver
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Grid Check-In Modal */}
      <Modal
        visible={showGridCheckIn}
        transparent
        animationType="fade"
        onRequestClose={() => {
          // Don't allow closing without checking in
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Grid size={32} color={colors.primary} strokeWidth={2} />
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Head to Grid
              </Text>
            </View>
            
            <View style={[styles.gridCheckInContent, { backgroundColor: colors.background }]}>
              <Text style={[styles.gridCheckInText, { color: colors.text }]}>
                Position: {selectedPosition === 'lead' ? 'LEAD' : 'CHASE'}
              </Text>
              <Text style={[styles.gridCheckInDescription, { color: colors.textSecondary }]}>
                {selectedPosition === 'lead' 
                  ? 'Position your car at the start line. You will set the pace for this run.'
                  : 'Position your car behind the lead driver. Follow their line closely.'}
              </Text>
              
              {!isCheckedIn ? (
                <TouchableOpacity
                  style={[styles.checkInButton, { backgroundColor: colors.primary }]}
                  onPress={handleGridCheckIn}
                >
                  <CheckCircle size={24} color="#FFFFFF" />
                  <Text style={styles.checkInButtonText}>Check In to Grid</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.checkedInStatus, { backgroundColor: colors.success + '20' }]}>
                  <CheckCircle size={24} color={colors.success} />
                  <Text style={[styles.checkedInText, { color: colors.success }]}>
                    Checked In! Calibrating sensors...
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Tandem Results Modal - Forced display */}
      <Modal
        visible={showTandemResultsModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          // Don't allow closing without viewing
        }}
      >
        <View style={styles.tandemResultsOverlay}>
          <View style={[styles.tandemResultsContent, { backgroundColor: colors.surface }]}>
            <View style={styles.tandemResultsHeader}>
              <Users size={32} color={colors.primary} strokeWidth={2} />
              <Text style={[styles.tandemResultsTitle, { color: colors.text }]}>
                Tandem Results
              </Text>
            </View>

            {tandemResult && (
              <>
                <View style={[styles.tandemResultsSummary, { backgroundColor: colors.background }]}>
                  <Text style={[styles.tandemResultsOpponent, { color: colors.text }]}>
                    vs. {tandemResult.challenger_id === user?.id 
                      ? tandemResult.opponent?.username 
                      : tandemResult.challenger?.username}
                  </Text>
                  <View style={[
                    styles.tandemResultsOutcome,
                    { 
                      backgroundColor: tandemResult.winner_id === user?.id 
                        ? colors.success + '20' 
                        : tandemResult.winner_id
                        ? colors.error + '20'
                        : colors.warning + '20'
                    }
                  ]}>
                    <Text style={[
                      styles.tandemResultsOutcomeText,
                      { 
                        color: tandemResult.winner_id === user?.id 
                          ? colors.success 
                          : tandemResult.winner_id
                          ? colors.error
                          : colors.warning
                      }
                    ]}>
                      {tandemResult.winner_id === user?.id ? '🏆 YOU WON!' : tandemResult.winner_id ? '❌ You Lost' : '🤝 TIE'}
                    </Text>
                  </View>
                  <Text style={[styles.tandemResultsDate, { color: colors.textSecondary }]}>
                    {new Date(tandemResult.created_at).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.tandemResultsActions}>
                  <TouchableOpacity
                    style={[styles.tandemResultsButton, { backgroundColor: colors.primary }]}
                    onPress={async () => {
                      await markTandemResultsViewed(tandemResult.id);
                      setShowTandemResultsModal(false);
                      setTandemResult(null);
                      // Navigate to create new tandem with same opponent
                      const opponentId = tandemResult.challenger_id === user?.id 
                        ? tandemResult.opponent_id 
                        : tandemResult.challenger_id;
                      const opponent = tandemResult.challenger_id === user?.id 
                        ? tandemResult.opponent 
                        : tandemResult.challenger;
                      if (opponent && selectedLayout) {
                        setSelectedOpponent({ id: opponentId, username: opponent.username });
                        setShowSearchModal(true);
                      }
                    }}
                  >
                    <Users size={20} color="#FFFFFF" />
                    <Text style={styles.tandemResultsButtonText}>Challenge Again</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.tandemResultsButton, { backgroundColor: colors.secondary }]}
                    onPress={async () => {
                      try {
                        await Share.share({
                          message: `Check out my tandem result! ${tandemResult.winner_id === user?.id ? 'I won!' : tandemResult.winner_id ? 'I lost, but it was close!' : 'It was a tie!'}`,
                        });
                      } catch (error: unknown) {
                        log.error('Share error', error instanceof Error ? error : new Error(String(error)));
                      }
                    }}
                  >
                    <Share2 size={20} color={colors.text} />
                    <Text style={[styles.tandemResultsButtonText, { color: colors.text }]}>Export</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.tandemResultsButton, { backgroundColor: colors.background }]}
                    onPress={async () => {
                      await markTandemResultsViewed(tandemResult.id);
                      setShowTandemResultsModal(false);
                      setTandemResult(null);
                    }}
                  >
                    <X size={20} color={colors.text} />
                    <Text style={[styles.tandemResultsButtonText, { color: colors.text }]}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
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
  scrollContent: {
    padding: 16,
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
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  tandemCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  tandemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tandemUsers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  tandemUser: {
    fontSize: 16,
    fontWeight: '700',
  },
  vsText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tandemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  tandemInfoText: {
    fontSize: 12,
  },
  tandemActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  tapToComplete: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  tapToView: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  winRateText: {
    fontSize: 12,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  searchInput: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 16,
  },
  searchResults: {
    maxHeight: 400,
  },
  loadingText: {
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  userCar: {
    fontSize: 12,
    marginTop: 2,
  },
  userWinRate: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  layoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  layoutItemInfo: {
    flex: 1,
  },
  layoutName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  layoutEvent: {
    fontSize: 12,
    marginTop: 2,
  },
  layoutLikes: {
    fontSize: 11,
    marginTop: 2,
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIndicatorText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    minHeight: 200,
  },
  positionButton: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  positionButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  positionDescription: {
    fontSize: 14,
    textAlign: 'center',
  },
  gridCheckInContent: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  gridCheckInText: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  gridCheckInDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  checkInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
  },
  checkInButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  checkedInStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
  },
  checkedInText: {
    fontSize: 16,
    fontWeight: '700',
  },
  tandemResultsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tandemResultsContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
  },
  tandemResultsHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  tandemResultsTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 12,
  },
  tandemResultsSummary: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'center',
  },
  tandemResultsOpponent: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  tandemResultsOutcome: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  tandemResultsOutcomeText: {
    fontSize: 20,
    fontWeight: '700',
  },
  tandemResultsDate: {
    fontSize: 12,
  },
  tandemResultsActions: {
    gap: 12,
  },
  tandemResultsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  tandemResultsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

