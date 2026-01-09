import React, { useState, useEffect, useMemo } from 'react';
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
  Swords,
  X,
  Search,
  Users,
  MapPin,
  Clock,
  Trophy,
  UserPlus,
  Filter,
  Share2,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getBattles, createBattle, getFriends, acceptBattle, denyBattle, getUserBattleWinRate, getPendingBattleCount, sendFriendRequest, searchDrivers, getUnviewedBattleResults, markBattleResultsViewed } from '@/services/api';
import { Layout, searchLayouts } from '@/services/layoutStorage';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import { SkeletonCard } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';

const log = createLogger('Battles');

interface Battle {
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
  challenger?: { username: string };
  opponent?: { username: string };
}

export default function BattlesScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [battles, setBattles] = useState<Battle[]>([]);
  const [selectedLayout, setSelectedLayout] = useState<Layout | null>(null);
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'friends' | 'event'>('all');
  const [layoutSearchQuery, setLayoutSearchQuery] = useState('');
  const [availableLayouts, setAvailableLayouts] = useState<Layout[]>([]);
  const [isLoadingLayouts, setIsLoadingLayouts] = useState(false);
  const [showBattleTypeModal, setShowBattleTypeModal] = useState(false);
  const [selectedOpponent, setSelectedOpponent] = useState<any>(null);
  const [pendingBattleCount, setPendingBattleCount] = useState(0);
  const [userWinRates, setUserWinRates] = useState<Record<string, number>>({});
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);
  const [showBattleResultsModal, setShowBattleResultsModal] = useState(false);
  const [battleResult, setBattleResult] = useState<any>(null);

  useEffect(() => {
    loadBattles();
    loadFriends();
    loadPendingBattleCount();
  }, []);

  // Refresh battles when returning to screen
  useFocusEffect(
    React.useCallback(() => {
      loadBattles();
      loadPendingBattleCount();
      checkForBattleResults();
    }, [])
  );

  const [isLoadingBattles, setIsLoadingBattles] = useState(true);
  const [battlesError, setBattlesError] = useState<string | null>(null);

  const loadBattles = async () => {
    try {
      setIsLoadingBattles(true);
      setBattlesError(null);
      log.info('Loading battles');
      const data = await getBattles();
      setBattles(data);
      log.info('Battles loaded successfully', { count: data.length });
    } catch (error: any) {
      log.error('Failed to load battles', error);
      setBattlesError(error?.message || 'Failed to load battles');
      setBattles([]);
    } finally {
      setIsLoadingBattles(false);
    }
  };

  const loadFriends = async () => {
    try {
      log.info('Loading friends for battles');
      const data = await getFriends();
      setFriends(data);
      
      // Load win rates for all friends
      const winRates: Record<string, number> = {};
      for (const friend of data) {
        try {
          const winRate = await getUserBattleWinRate(friend.id);
          winRates[friend.id] = winRate;
        } catch (error: any) {
          log.warn(`Failed to load win rate for ${friend.username}`, error);
          // Continue with other friends
        }
      }
      setUserWinRates(winRates);
      log.info('Friends and win rates loaded', { count: data.length });
    } catch (error: any) {
      log.error('Failed to load friends', error);
      setFriends([]);
    }
  };

  const loadPendingBattleCount = async () => {
    try {
      log.info('Loading pending battle count');
      const count = await getPendingBattleCount();
      setPendingBattleCount(count);
      log.info('Pending battle count loaded', { count });
    } catch (error: any) {
      log.error('Failed to load pending battle count', error);
      setPendingBattleCount(0);
    }
  };

  const checkForBattleResults = async () => {
    try {
      log.info('Checking for battle results');
      const results = await getUnviewedBattleResults();
      if (results.length > 0) {
        setBattleResult(results[0]);
        setShowBattleResultsModal(true);
        log.info('Battle results found', { count: results.length });
      }
    } catch (error: any) {
      log.error('Failed to check for battle results', error);
      // Don't show error to user for this - it's a background check
    }
  };

  const [isCreatingBattle, setIsCreatingBattle] = useState(false);

  const handleCreateBattle = async (opponentUsername: string, battleType: 'one_and_done' | 'best_of_3' = 'one_and_done') => {
    if (!selectedLayout) {
      Alert.alert('Layout Required', 'Please select a layout before creating a battle.');
      setShowBattleTypeModal(false);
      setShowSearchModal(false);
      setShowLayoutModal(true);
      return;
    }

    if (!opponentUsername) {
      Alert.alert('Opponent Required', 'Please select an opponent.');
      return;
    }

    setIsCreatingBattle(true);
    try {
      log.info('Creating battle', { opponentUsername, layoutId: selectedLayout.id, battleType });
      const battleId = await createBattle(opponentUsername, selectedLayout.id);
      log.info('Battle created successfully', { battleId });
      
      Alert.alert('Battle Created', `Battle challenge sent to ${opponentUsername}!`);
      setShowSearchModal(false);
      setShowBattleTypeModal(false);
      setSelectedOpponent(null);
      setSearchQuery('');
      setSearchResults([]);
      
      // Reload battles to show the new pending battle
      await loadBattles();
      await loadPendingBattleCount();
      
      // Show success feedback
      log.info('Battle creation complete', { battleId });
    } catch (error: any) {
      log.error('Failed to create battle', error);
      Alert.alert('Error', error?.message || 'Failed to create battle. Please try again.');
    } finally {
      setIsCreatingBattle(false);
    }
  };

  const [processingBattleId, setProcessingBattleId] = useState<string | null>(null);

  const handleAcceptBattle = async (battleId: string) => {
    setProcessingBattleId(battleId);
    try {
      await acceptBattle(battleId);
      Alert.alert('Battle Accepted', 'You have accepted the challenge!');
      loadBattles();
      loadPendingBattleCount();
      // Navigate to scoring screen with battle context
      router.push({
        pathname: '/scoring',
        params: { battleId },
      });
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to accept battle');
    } finally {
      setProcessingBattleId(null);
    }
  };

  const handleDenyBattle = async (battleId: string) => {
    setProcessingBattleId(battleId);
    try {
      await denyBattle(battleId);
      Alert.alert('Battle Denied', 'You have denied the challenge.');
      loadBattles();
      loadPendingBattleCount();
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to deny battle');
    } finally {
      setProcessingBattleId(null);
    }
  };

  const handleAddFriend = async (username: string) => {
    try {
      await sendFriendRequest(username);
      Alert.alert('Friend Request Sent', `Friend request sent to ${username}`);
      loadFriends();
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to send friend request');
    }
  };

  const getBattleStatus = (battle: Battle) => {
    if (battle.status === 'completed') {
      if (battle.winner_id === user?.id) return 'Won';
      return 'Lost';
    }
    if (battle.status === 'accepted') return 'Accepted';
    if (battle.status === 'pending') {
      if (battle.challenger_id === user?.id) return 'Pending (You)';
      return 'Pending (Them)';
    }
    return battle.status;
  };

  // Filter out expired battles and check expiration
  const filteredBattles = battles
    .filter(battle => {
      // Check if battle has expired
      const expiresAt = new Date(battle.expires_at);
      if (expiresAt < new Date() && battle.status === 'pending') {
        // Auto-update expired battles (in real app, this would be done server-side)
        return false; // Don't show expired battles
      }
      
      if (filterType === 'friends') {
        const opponentId = battle.challenger_id === user?.id ? battle.opponent_id : battle.challenger_id;
        return friends.some(f => f.id === opponentId);
      }
      // TODO: Filter by event when event system is implemented
      return true;
    })
    .sort((a, b) => {
      // Sort by: pending first, then by date
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  // Load layouts when modal opens
  useEffect(() => {
    if (showLayoutModal) {
      loadLayouts();
    }
  }, [showLayoutModal]);

  // Search layouts when query changes
  useEffect(() => {
    if (showLayoutModal) {
      const timeoutId = setTimeout(() => {
        loadLayouts();
      }, 300); // Debounce search
      return () => clearTimeout(timeoutId);
    }
  }, [layoutSearchQuery, showLayoutModal]);

  // Search drivers when query changes
  useEffect(() => {
    if (showSearchModal && searchQuery.trim().length >= 2) {
      const timeoutId = setTimeout(() => {
        searchDriversQuery();
      }, 500); // Debounce search
      return () => clearTimeout(timeoutId);
    } else if (showSearchModal && searchQuery.trim().length === 0) {
      setSearchResults([]);
    }
  }, [searchQuery, showSearchModal]);

  const loadLayouts = async () => {
    setIsLoadingLayouts(true);
    try {
      const layouts = await searchLayouts(layoutSearchQuery, user?.current_event_id);
      setAvailableLayouts(layouts);
      log.info('Layouts loaded for battles', { count: layouts.length, query: layoutSearchQuery });
    } catch (error: any) {
      log.error('Failed to load layouts', error);
      Alert.alert('Error', 'Failed to load layouts. Please try again.');
    } finally {
      setIsLoadingLayouts(false);
    }
  };

  const searchDriversQuery = async () => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearchingDrivers(true);
    try {
      log.info('Searching drivers', { query: searchQuery });
      const results = await searchDrivers(searchQuery);
      setSearchResults(results);
      log.info('Drivers search complete', { query: searchQuery, count: results.length });
      
      // Load win rates for search results
      const winRates: Record<string, number> = {};
      for (const result of results) {
        try {
          const winRate = await getUserBattleWinRate(result.id);
          winRates[result.id] = winRate;
        } catch (error: any) {
          log.warn(`Failed to load win rate for ${result.username}`, error);
          // Continue with other results
        }
      }
      setUserWinRates(prev => ({ ...prev, ...winRates }));
    } catch (error: any) {
      log.error('Failed to search drivers', error);
      Alert.alert('Search Error', error?.message || 'Failed to search drivers. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearchingDrivers(false);
    }
  };

  const filteredUsers = useMemo(() => {
    // Combine friends and search results
    const allUsers = [...friends];
    
    // Add search results that aren't already in friends
    searchResults.forEach(result => {
      if (!allUsers.some(u => u.id === result.id)) {
        allUsers.push(result);
      }
    });
    
    if (!searchQuery.trim()) return friends;
    
    // Filter by search query
    return allUsers.filter(user => 
      user.username.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [friends, searchResults, searchQuery]);

  // Get win rate for a user
  const getUserWinRate = (userId: string): number => {
    return userWinRates[userId] || 0;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <Text style={[styles.title, { color: colors.text }]}>Battles</Text>
        
        {/* Layout Dropdown */}
        <TouchableOpacity
          style={[styles.layoutSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setShowLayoutModal(true)}
        >
          <MapPin size={20} color={colors.primary} />
          <Text style={[styles.layoutSelectorText, { color: selectedLayout ? colors.text : colors.textSecondary }]}>
            {selectedLayout ? selectedLayout.name : 'Select Layout'}
          </Text>
          <Search size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              { 
                backgroundColor: filterType === 'all' ? colors.primary : colors.surface,
              }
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
              { 
                backgroundColor: filterType === 'friends' ? colors.primary : colors.surface,
              }
            ]}
            onPress={() => setFilterType('friends')}
          >
            <Users size={16} color={filterType === 'friends' ? '#FFFFFF' : colors.text} />
            <Text style={[
              styles.filterText,
              { color: filterType === 'friends' ? '#FFFFFF' : colors.text }
            ]}>
              Friends
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              { 
                backgroundColor: filterType === 'event' ? colors.primary : colors.surface,
              }
            ]}
            onPress={() => setFilterType('event')}
          >
            <MapPin size={16} color={filterType === 'event' ? '#FFFFFF' : colors.text} />
            <Text style={[
              styles.filterText,
              { color: filterType === 'event' ? '#FFFFFF' : colors.text }
            ]}>
              Event
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingBattles}
            onRefresh={loadBattles}
            tintColor={colors.primary}
          />
        }
      >
        {isLoadingBattles ? (
          <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ) : battlesError ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyText, { color: colors.error }]}>{battlesError}</Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={loadBattles}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredBattles.length === 0 ? (
          <EmptyState
            icon={<Swords size={64} color={colors.textSecondary} strokeWidth={1.5} />}
            title="No battles yet"
            message="Challenge a friend to a head-to-head battle! Select a layout and find an opponent."
            actionLabel="Create Battle"
            onAction={() => setShowBattleTypeModal(true)}
          />
        ) : (
          filteredBattles.map((battle) => {
            const opponent = battle.challenger_id === user?.id 
              ? battle.opponent 
              : battle.challenger;
            const status = getBattleStatus(battle);
            const isPending = battle.status === 'pending' && battle.opponent_id === user?.id;

            return (
              <TouchableOpacity
                key={battle.id}
                style={[styles.battleCard, { backgroundColor: colors.surface }]}
                onPress={() => {
                  if (isPending) {
                    Alert.alert(
                      'Battle Challenge',
                      `${opponent?.username || 'Unknown'} challenged you!`,
                      [
                        { text: 'Deny', style: 'destructive', onPress: () => {} },
                        { text: 'Accept', onPress: () => router.push('/scoring') },
                      ]
                    );
                  } else {
                    router.push('/scoring');
                  }
                }}
              >
                <View style={styles.battleHeader}>
                  <View style={styles.battleOpponent}>
                    <Text style={[styles.opponentName, { color: colors.text }]}>
                      {opponent?.username || 'Unknown'}
                    </Text>
                    <Text style={[styles.battleDate, { color: colors.textSecondary }]}>
                      {new Date(battle.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { 
                      backgroundColor: battle.status === 'completed' 
                        ? (battle.winner_id === user?.id ? colors.success : colors.error)
                        : colors.background
                    }
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: battle.status === 'completed' ? '#FFFFFF' : colors.text }
                    ]}>
                      {status}
                    </Text>
                  </View>
                </View>
                {/* Win Rate Display */}
                {battle.status === 'completed' && opponent && (
                  <View style={styles.winRateContainer}>
                    <Text style={[styles.winRateLabel, { color: colors.textSecondary }]}>
                      Win Rate: {getUserWinRate((battle.challenger_id === user?.id ? battle.opponent_id : battle.challenger_id) || '')}%
                    </Text>
                  </View>
                )}
                
                {isPending && (
                  <View style={[styles.pendingActions, { backgroundColor: colors.background }]}>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colors.error }]}
                      onPress={() => handleDenyBattle(battle.id)}
                    >
                      <X size={20} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>Deny</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colors.primary }]}
                      onPress={() => handleAcceptBattle(battle.id)}
                    >
                      <Trophy size={20} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>Accept</Text>
                    </TouchableOpacity>
                  </View>
                )}
                
                {/* Expiration Warning */}
                {battle.status === 'pending' && new Date(battle.expires_at) < new Date(Date.now() + 3600000) && (
                  <View style={[styles.expirationWarning, { backgroundColor: colors.warning + '20' }]}>
                    <Clock size={14} color={colors.warning} />
                    <Text style={[styles.expirationText, { color: colors.warning }]}>
                      Expires in {Math.round((new Date(battle.expires_at).getTime() - Date.now()) / 3600000)}h
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Search Drivers Button */}
      <View style={[styles.fabContainer, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={() => {
            if (!selectedLayout) {
              Alert.alert('Layout Required', 'Please select a layout before searching for drivers.');
              return;
            }
            setShowSearchModal(true);
          }}
        >
          <Swords size={24} color="#FFFFFF" />
          <Text style={styles.fabText}>Find Opponent</Text>
        </TouchableOpacity>
      </View>

      {/* Layout Selection Modal */}
      <Modal
        visible={showLayoutModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLayoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Layout</Text>
              <TouchableOpacity onPress={() => setShowLayoutModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={[styles.searchContainer, { backgroundColor: colors.background }]}>
              <Search size={20} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search layouts..."
                placeholderTextColor={colors.textSecondary}
                value={layoutSearchQuery}
                onChangeText={setLayoutSearchQuery}
              />
            </View>
            
            <ScrollView style={styles.layoutList}>
              {/* Create Layout Button */}
              <TouchableOpacity
                style={[styles.layoutItem, { backgroundColor: colors.primary, marginBottom: 12 }]}
                onPress={() => {
                  setShowLayoutModal(false);
                  router.push('/sitelap');
                }}
              >
                <MapPin size={24} color="#FFFFFF" />
                <Text style={[styles.layoutItemText, { color: '#FFFFFF', fontWeight: '700' }]}>
                  Create New Layout
                </Text>
              </TouchableOpacity>

              {/* Layout List */}
              {isLoadingLayouts ? (
                <View style={styles.loadingContainer}>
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
                availableLayouts.map((layout) => (
                  <TouchableOpacity
                    key={layout.id}
                    style={[
                      styles.layoutItem,
                      {
                        backgroundColor: selectedLayout?.id === layout.id ? colors.primary : colors.background,
                        borderColor: selectedLayout?.id === layout.id ? colors.primary : colors.border,
                        borderWidth: selectedLayout?.id === layout.id ? 2 : 1,
                      },
                    ]}
                    onPress={() => {
                      setSelectedLayout(layout);
                      setShowLayoutModal(false);
                      log.info('Layout selected for battle', { layoutId: layout.id, name: layout.name });
                    }}
                  >
                    <MapPin size={24} color={selectedLayout?.id === layout.id ? '#FFFFFF' : colors.primary} />
                    <View style={styles.layoutItemInfo}>
                      <Text
                        style={[
                          styles.layoutItemText,
                          { color: selectedLayout?.id === layout.id ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {layout.name}
                      </Text>
                      {layout.eventName && (
                        <Text
                          style={[
                            styles.layoutItemEvent,
                            { color: selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
                          ]}
                        >
                          {layout.eventName}
                        </Text>
                      )}
                      {layout.likes !== undefined && layout.likes > 0 && (
                        <Text
                          style={[
                            styles.layoutItemLikes,
                            { color: selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
                          ]}
                        >
                          {layout.likes} likes
                        </Text>
                      )}
                    </View>
                    {selectedLayout?.id === layout.id && (
                      <View style={styles.selectedIndicator}>
                        <Text style={styles.selectedIndicatorText}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Search Drivers Modal */}
      <Modal
        visible={showSearchModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSearchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Search Drivers to Battle</Text>
              <TouchableOpacity onPress={() => setShowSearchModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={[styles.searchContainer, { backgroundColor: colors.background }]}>
              <Search size={20} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search by name..."
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <ScrollView style={styles.userList}>
              {isSearchingDrivers ? (
                <View style={styles.loadingContainer}>
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Searching drivers...</Text>
                </View>
              ) : filteredUsers.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Users size={48} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    {searchQuery ? 'No drivers found' : 'Start typing to search drivers'}
                  </Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    Search by username to find drivers to challenge
                  </Text>
                </View>
              ) : (
                filteredUsers.map((driver) => {
                  const isFriend = friends.some(f => f.id === driver.id);
                  const isOnline = driver.current_status === 'drifting' || driver.current_status === 'event_selection';
                  const isAtSameEvent = driver.current_event_id && user?.current_event_id && driver.current_event_id === user.current_event_id;
                  
                  return (
                    <TouchableOpacity
                      key={driver.id}
                      style={[styles.userItem, { backgroundColor: colors.background }]}
                      onPress={() => {
                        if (!isFriend) {
                          Alert.alert(
                            'Add Friend First',
                            'You need to add this driver as a friend before challenging them.',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              { 
                                text: 'Add Friend', 
                                onPress: () => handleAddFriend(driver.username)
                              }
                            ]
                          );
                        } else {
                          setSelectedOpponent(driver);
                          setShowBattleTypeModal(true);
                        }
                      }}
                    >
                      <View style={styles.userInfo}>
                        <View style={styles.userNameRow}>
                          <Text style={[styles.userName, { color: colors.text }]}>{driver.username}</Text>
                          {isOnline && (
                            <View style={[styles.onlineIndicator, { backgroundColor: colors.success }]} />
                          )}
                        </View>
                        {driver.car_make && driver.car_model && (
                          <Text style={[styles.userCar, { color: colors.textSecondary }]}>
                            {driver.car_make} {driver.car_model}
                          </Text>
                        )}
                        {(isFriend || getUserWinRate(driver.id) > 0) && (
                          <Text style={[styles.userWinRate, { color: colors.primary }]}>
                            Win Rate: {getUserWinRate(driver.id)}%
                          </Text>
                        )}
                        {isAtSameEvent && (
                          <View style={styles.eventMatchRow}>
                            <MapPin size={12} color={colors.primary} />
                            <Text style={[styles.eventMatchText, { color: colors.primary }]}>
                              At same event
                            </Text>
                          </View>
                        )}
                        {!isFriend && (
                          <Text style={[styles.userCar, { color: colors.textSecondary, fontStyle: 'italic' }]}>
                            Not a friend - tap to add
                          </Text>
                        )}
                      </View>
                      {isFriend ? (
                        <Swords size={20} color={colors.primary} />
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

      {/* Battle Results Modal */}
      <Modal
        visible={showBattleResultsModal}
        transparent
        animationType="fade"
        onRequestClose={async () => {
          if (battleResult) {
            try {
              await markBattleResultsViewed(battleResult.id);
            } catch (error) {
              log.error('Failed to mark results viewed', error);
            }
          }
          setShowBattleResultsModal(false);
          setBattleResult(null);
        }}
      >
        <View style={styles.battleResultsOverlay}>
          <View style={[styles.battleResultsContent, { backgroundColor: colors.surface }]}>
            <View style={styles.battleResultsHeader}>
              <Trophy size={48} color={colors.primary} />
              <Text style={[styles.battleResultsTitle, { color: colors.text }]}>Battle Results</Text>
            </View>
            
            {battleResult && (
              <>
                <View style={[styles.battleResultsSummary, { backgroundColor: colors.background }]}>
                  <Text style={[styles.battleResultsOpponent, { color: colors.text }]}>
                    vs {battleResult.opponent?.username || 'Unknown'}
                  </Text>
                  
                  <View style={[
                    styles.battleResultsOutcome,
                    { 
                      backgroundColor: battleResult.winner_id === user?.id 
                        ? colors.success 
                        : battleResult.winner_id 
                        ? colors.error 
                        : colors.background
                    }
                  ]}>
                    <Text style={[styles.battleResultsOutcomeText, { 
                      color: battleResult.winner_id === user?.id || battleResult.winner_id 
                        ? '#FFFFFF' 
                        : colors.text 
                    }]}>
                      {battleResult.winner_id === user?.id 
                        ? '🎉 You Won!' 
                        : battleResult.winner_id 
                        ? 'You Lost' 
                        : 'Tie'}
                    </Text>
                  </View>
                  
                  {battleResult.challenger_score !== undefined && battleResult.opponent_score !== undefined && (
                    <View style={{ marginTop: 16, alignItems: 'center' }}>
                      <Text style={[styles.battleResultsDate, { color: colors.textSecondary }]}>
                        Your Score: {battleResult.challenger_id === user?.id ? battleResult.challenger_score : battleResult.opponent_score}
                      </Text>
                      <Text style={[styles.battleResultsDate, { color: colors.textSecondary }]}>
                        Opponent Score: {battleResult.challenger_id === user?.id ? battleResult.opponent_score : battleResult.challenger_score}
                      </Text>
                    </View>
                  )}
                  
                  <Text style={[styles.battleResultsDate, { color: colors.textSecondary, marginTop: 12 }]}>
                    {new Date(battleResult.completed_at || battleResult.created_at).toLocaleDateString()}
                  </Text>
                </View>
                
                <View style={styles.battleResultsActions}>
                  <TouchableOpacity
                    style={[styles.battleResultsButton, { backgroundColor: colors.primary }]}
                    onPress={async () => {
                      if (battleResult) {
                        try {
                          await markBattleResultsViewed(battleResult.id);
                        } catch (error) {
                          log.error('Failed to mark results viewed', error);
                        }
                      }
                      setShowBattleResultsModal(false);
                      setBattleResult(null);
                      // Navigate to battle details or run detail
                      if (battleResult.challenger_run_id && battleResult.challenger_id === user?.id) {
                        router.push(`/run-detail?runId=${battleResult.challenger_run_id}`);
                      } else if (battleResult.opponent_run_id && battleResult.opponent_id === user?.id) {
                        router.push(`/run-detail?runId=${battleResult.opponent_run_id}`);
                      }
                    }}
                  >
                    <Text style={styles.battleResultsButtonText}>View Run</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.battleResultsButton, { backgroundColor: colors.secondary }]}
                    onPress={async () => {
                      if (battleResult) {
                        try {
                          await markBattleResultsViewed(battleResult.id);
                        } catch (error) {
                          log.error('Failed to mark results viewed', error);
                        }
                      }
                      setShowBattleResultsModal(false);
                      setBattleResult(null);
                    }}
                  >
                    <Text style={[styles.battleResultsButtonText, { color: colors.text }]}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Battle Type Selection Modal */}
      <Modal
        visible={showBattleTypeModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowBattleTypeModal(false);
          setSelectedOpponent(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Challenge {selectedOpponent?.username}
              </Text>
              <TouchableOpacity onPress={() => {
                setShowBattleTypeModal(false);
                setSelectedOpponent(null);
              }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
              Choose battle format:
            </Text>
            
            {selectedLayout && (
              <View style={[styles.selectedLayoutInfo, { backgroundColor: colors.background }]}>
                <MapPin size={16} color={colors.primary} />
                <Text style={[styles.selectedLayoutText, { color: colors.text }]}>
                  Layout: {selectedLayout.name}
                </Text>
              </View>
            )}
            
            {!selectedLayout && (
              <View style={[styles.warningBox, { backgroundColor: colors.error + '20', borderColor: colors.error }]}>
                <Text style={[styles.warningText, { color: colors.error }]}>
                  ⚠️ Please select a layout first
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.battleTypeButton, 
                { 
                  backgroundColor: colors.primary,
                  opacity: (!selectedLayout || isCreatingBattle) ? 0.5 : 1,
                }
              ]}
              onPress={() => {
                if (!selectedLayout) {
                  Alert.alert('Layout Required', 'Please select a layout before creating a battle.');
                  setShowBattleTypeModal(false);
                  setShowLayoutModal(true);
                  return;
                }
                if (selectedOpponent && !isCreatingBattle) {
                  handleCreateBattle(selectedOpponent.username, 'one_and_done');
                }
              }}
              disabled={!selectedLayout || isCreatingBattle}
            >
              {isCreatingBattle ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.battleTypeButtonText}>One and Done</Text>
                  <Text style={[styles.battleTypeDescription, { color: '#FFFFFF' }]}>
                    Single run, highest score wins
                  </Text>
                </>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.battleTypeButton, 
                { 
                  backgroundColor: colors.secondary,
                  opacity: (!selectedLayout || isCreatingBattle) ? 0.5 : 1,
                }
              ]}
              onPress={() => {
                if (!selectedLayout) {
                  Alert.alert('Layout Required', 'Please select a layout before creating a battle.');
                  setShowBattleTypeModal(false);
                  setShowLayoutModal(true);
                  return;
                }
                if (selectedOpponent && !isCreatingBattle) {
                  handleCreateBattle(selectedOpponent.username, 'best_of_3');
                }
              }}
              disabled={!selectedLayout || isCreatingBattle}
            >
              <Text style={[styles.battleTypeButtonText, { color: colors.text }]}>Best of 3</Text>
              <Text style={[styles.battleTypeDescription, { color: colors.textSecondary }]}>
                Three runs, best score wins
              </Text>
            </TouchableOpacity>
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
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 16,
  },
  layoutSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  layoutSelectorText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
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
    paddingHorizontal: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
    borderRadius: 16,
    marginTop: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  battleCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  battleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  battleOpponent: {
    flex: 1,
  },
  opponentName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  battleDate: {
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pendingActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    borderRadius: 12,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  layoutList: {
    maxHeight: 400,
  },
  layoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  layoutItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  userList: {
    maxHeight: 400,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  userCar: {
    fontSize: 12,
  },
  userWinRate: {
    fontSize: 11,
    marginTop: 2,
  },
  eventMatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  eventMatchText: {
    fontSize: 11,
    fontWeight: '600',
  },
  winRateContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  winRateLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  expirationWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  expirationText: {
    fontSize: 12,
    fontWeight: '600',
  },
  battleTypeButton: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  battleTypeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  battleTypeDescription: {
    fontSize: 12,
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 20,
    textAlign: 'center',
  },
  selectedLayoutInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  selectedLayoutText: {
    fontSize: 14,
    fontWeight: '600',
  },
  warningBox: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    alignItems: 'center',
  },
  warningText: {
    fontSize: 14,
    fontWeight: '600',
  },
  layoutItemInfo: {
    flex: 1,
    marginLeft: 8,
  },
  layoutItemEvent: {
    fontSize: 12,
    marginTop: 4,
  },
  layoutItemLikes: {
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
  loadingText: {
    fontSize: 14,
    marginTop: 8,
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
  emptyContainer: {
    padding: 48,
    alignItems: 'center',
  },
  battleResultsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  battleResultsContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
  },
  battleResultsHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  battleResultsTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 12,
  },
  battleResultsSummary: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'center',
  },
  battleResultsOpponent: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  battleResultsOutcome: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  battleResultsOutcomeText: {
    fontSize: 20,
    fontWeight: '700',
  },
  battleResultsDate: {
    fontSize: 12,
  },
  battleResultsActions: {
    gap: 12,
  },
  battleResultsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  battleResultsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

