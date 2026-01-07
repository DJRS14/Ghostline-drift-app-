import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  useWindowDimensions,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Users,
  Search,
  X,
  Star,
  MapPin,
  UserPlus,
  Check,
  User as UserIcon,
  Filter,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFriends, getUsersByStatus, sendFriendRequest, acceptFriendRequest, rejectFriendRequest, getPendingFriendRequests, getSentFriendRequests, searchDrivers, UserProfile } from '@/services/api';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { useToast } from '@/contexts/ToastContext';

type FriendFilter = 'all' | 'favorites' | 'event';

export default function FriendsScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [filterType, setFilterType] = useState<FriendFilter>('all');
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [autofillSuggestions, setAutofillSuggestions] = useState<UserProfile[]>([]);
  const [showAutofill, setShowAutofill] = useState(false);
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const [showSentRequestsModal, setShowSentRequestsModal] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [isLoadingSentRequests, setIsLoadingSentRequests] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    loadFriends();
    loadPendingRequests();
    loadSentRequests();
  }, []);

  const loadFriends = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getFriends();
      setFriends(data);
    } catch (error: any) {
      console.error('Failed to load friends:', error);
      setError(error?.message || 'Failed to load friends');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPendingRequests = async () => {
    try {
      setIsLoadingRequests(true);
      const data = await getPendingFriendRequests();
      setPendingRequests(data);
    } catch (error: any) {
      console.error('Failed to load pending requests:', error);
      // Don't show error alert for requests, just log it
    } finally {
      setIsLoadingRequests(false);
    }
  };

  const loadSentRequests = async () => {
    try {
      setIsLoadingSentRequests(true);
      const data = await getSentFriendRequests();
      setSentRequests(data);
    } catch (error: any) {
      console.error('Failed to load sent requests:', error);
      // Don't show error alert for requests, just log it
    } finally {
      setIsLoadingSentRequests(false);
    }
  };

  // Load autofill suggestions as user types (with debouncing)
  const autofillDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const loadAutofillSuggestions = async (query: string) => {
    // Clear existing debounce
    if (autofillDebounceRef.current) {
      clearTimeout(autofillDebounceRef.current);
    }

    if (!query.trim() || query.trim().length < 1) {
      setAutofillSuggestions([]);
      setShowAutofill(false);
      return;
    }

    // Debounce autofill requests (150ms for quick response)
    autofillDebounceRef.current = setTimeout(async () => {
      try {
        const results = await searchDrivers(query.trim(), 5); // Limit to 5 for autofill
        setAutofillSuggestions(results);
        setShowAutofill(results.length > 0);
      } catch (error) {
        console.error('Autofill search error:', error);
        setAutofillSuggestions([]);
        setShowAutofill(false);
      }
    }, 150);
  };

  const handleAddFriend = async (username: string) => {
    try {
      await sendFriendRequest(username);
      showToast(`Friend request sent to ${username}`, 'success');
      loadFriends();
      loadSentRequests(); // Reload sent requests to show the new one
      setShowSearchModal(false); // Close search modal after sending
    } catch (error: any) {
      console.error('Failed to send friend request:', error);
      showToast(error?.message || 'Failed to send friend request', 'error');
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await acceptFriendRequest(requestId);
      showToast('Friend request accepted!', 'success');
      loadPendingRequests();
      loadFriends(); // Reload friends list to show the new friend
      // Small delay to ensure database is updated
      setTimeout(() => {
        loadFriends();
      }, 500);
    } catch (error: any) {
      console.error('Failed to accept friend request:', error);
      showToast(error?.message || 'Failed to accept friend request', 'error');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      await rejectFriendRequest(requestId);
      showToast('Friend request rejected', 'info');
      loadPendingRequests();
    } catch (error: any) {
      console.error('Failed to reject friend request:', error);
      showToast(error?.message || 'Failed to reject friend request', 'error');
    }
  };

  const toggleFavorite = (friendId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(friendId)) {
        newFavorites.delete(friendId);
      } else {
        newFavorites.add(friendId);
      }
      return newFavorites;
    });
  };

  const filteredFriends = useMemo(() => {
    let filtered = friends;

    if (filterType === 'favorites') {
      filtered = filtered.filter(f => favorites.has(f.id));
    } else if (filterType === 'event') {
      // Filter by current event
      const eventDrivers = friends.filter(f => f.current_event_id === user?.current_event_id);
      filtered = eventDrivers;
    }

    if (searchQuery.trim()) {
      filtered = filtered.filter(f =>
        f.username.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered;
  }, [friends, filterType, searchQuery, favorites, user?.current_event_id]);

  const eventDrivers = useMemo(() => {
    if (!user?.current_event_id) return [];
    return friends.filter(f => f.current_event_id === user.current_event_id);
  }, [friends, user?.current_event_id]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Friends</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            onPress={() => setShowRequestsModal(true)}
            style={styles.requestButton}
          >
            <Users size={24} color={colors.text} />
            {pendingRequests.length > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.error }]}>
                <Text style={styles.badgeText}>{pendingRequests.length}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSearchModal(true)}>
            <Search size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Buttons */}
      <View style={[styles.filterContainer, { paddingHorizontal: padding }]}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: filterType === 'all' ? colors.primary : colors.surface },
          ]}
          onPress={() => setFilterType('all')}
        >
          <Text style={[
            styles.filterText,
            { color: filterType === 'all' ? '#FFFFFF' : colors.text },
          ]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: filterType === 'favorites' ? colors.primary : colors.surface },
          ]}
          onPress={() => setFilterType('favorites')}
        >
          <Star size={16} color={filterType === 'favorites' ? '#FFFFFF' : colors.text} />
          <Text style={[
            styles.filterText,
            { color: filterType === 'favorites' ? '#FFFFFF' : colors.text },
          ]}>
            Favorites
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: filterType === 'event' ? colors.primary : colors.surface },
          ]}
          onPress={() => setFilterType('event')}
        >
          <MapPin size={16} color={filterType === 'event' ? '#FFFFFF' : colors.text} />
          <Text style={[
            styles.filterText,
            { color: filterType === 'event' ? '#FFFFFF' : colors.text },
          ]}>
            At Event ({eventDrivers.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadFriends}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyText, { color: colors.text }]}>Loading friends...</Text>
          </View>
        ) : error ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyText, { color: colors.error }]}>{error}</Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={loadFriends}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredFriends.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Users size={48} color={colors.textSecondary} strokeWidth={2} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              {filterType === 'favorites' ? 'No favorite friends yet' :
               filterType === 'event' ? 'No friends at your event' :
               'No friends yet'}
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              {filterType === 'all' ? 'Tap the search icon to find and add friends' :
               'Try a different filter or add more friends'}
            </Text>
          </View>
        ) : (
          filteredFriends.map((friend) => {
            const isFavorite = favorites.has(friend.id);
            const isAtEvent = friend.current_event_id === user?.current_event_id;
            const isActive = friend.current_status === 'drifting' || friend.current_status === 'event_selection';

            return (
              <TouchableOpacity
                key={friend.id}
                style={[styles.friendCard, { backgroundColor: colors.surface }]}
                onPress={() => {
                  router.push({
                    pathname: '/friend-profile',
                    params: {
                      friendId: friend.id,
                      username: friend.username,
                      carMake: friend.car_make || '',
                      carModel: friend.car_model || '',
                      carMods: friend.car_modifications || '',
                    },
                  });
                }}
              >
                <View style={styles.friendInfo}>
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <UserIcon size={24} color="#FFFFFF" />
                    {isActive && (
                      <View style={[styles.activeDot, { backgroundColor: colors.success }]} />
                    )}
                  </View>
                  <View style={styles.friendDetails}>
                    <View style={styles.friendNameRow}>
                      <Text style={[styles.friendName, { color: colors.text }]}>
                        {friend.username}
                      </Text>
                      {isFavorite && (
                        <Star size={16} color={colors.warning} fill={colors.warning} />
                      )}
                    </View>
                    {friend.car_make && friend.car_model && (
                      <Text style={[styles.friendCar, { color: colors.textSecondary }]}>
                        {friend.car_make} {friend.car_model}
                      </Text>
                    )}
                    {isAtEvent && (
                      <View style={styles.eventBadge}>
                        <MapPin size={12} color={colors.primary} />
                        <Text style={[styles.eventText, { color: colors.primary }]}>
                          At your event
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => toggleFavorite(friend.id)}
                  style={styles.favoriteButton}
                >
                  <Star
                    size={20}
                    color={isFavorite ? colors.warning : colors.textSecondary}
                    fill={isFavorite ? colors.warning : 'none'}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Search Modal */}
      <Modal
        visible={showSearchModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSearchModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Search Drivers</Text>
              <TouchableOpacity onPress={() => {
                setShowSearchModal(false);
                setSearchQuery(''); // Clear search when closing
                setAutofillSuggestions([]);
                setShowAutofill(false);
              }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.searchWrapper}>
              <View style={[styles.searchContainer, { backgroundColor: colors.background }]}>
                <Search size={20} color={colors.textSecondary} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Search by name..."
                  placeholderTextColor={colors.textSecondary}
                  value={searchQuery}
                  onChangeText={(text) => {
                    setSearchQuery(text);
                    // Show autofill suggestions as user types
                    if (text.trim().length >= 1) {
                      loadAutofillSuggestions(text);
                    } else {
                      setAutofillSuggestions([]);
                      setShowAutofill(false);
                    }
                  }}
                  onFocus={() => {
                    // Show suggestions when input is focused if there's text
                    if (searchQuery.trim().length >= 1) {
                      setShowAutofill(true);
                    }
                  }}
                  onBlur={() => {
                    // Delay hiding autofill to allow tap on suggestion
                    setTimeout(() => setShowAutofill(false), 200);
                  }}
                  autoFocus
                  returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setAutofillSuggestions([]);
                      setShowAutofill(false);
                    }}
                  >
                    <X size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
              
              {/* Autofill Suggestions Dropdown */}
              {showAutofill && autofillSuggestions.length > 0 && (
                <View style={[styles.autofillContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <ScrollView 
                    style={styles.autofillList}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                  >
                    {autofillSuggestions.map((suggestion) => {
                      const isAlreadyFriend = friends.some(f => f.id === suggestion.id);
                      return (
                        <TouchableOpacity
                          key={suggestion.id}
                          style={[styles.autofillItem, { backgroundColor: colors.background }]}
                          onPress={() => {
                            // Autofill the search query when user taps suggestion
                            setSearchQuery(suggestion.username);
                            setShowAutofill(false);
                            // Focus will trigger the full search results below
                          }}
                        >
                          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                            <UserIcon size={20} color="#FFFFFF" />
                          </View>
                          <View style={styles.autofillInfo}>
                            <Text style={[styles.autofillName, { color: colors.text }]}>
                              {suggestion.username}
                            </Text>
                            {suggestion.car_make && suggestion.car_model && (
                              <Text style={[styles.autofillCar, { color: colors.textSecondary }]}>
                                {suggestion.car_make} {suggestion.car_model}
                              </Text>
                            )}
                          </View>
                          {isAlreadyFriend ? (
                            <Check size={18} color={colors.success} />
                          ) : (
                            <UserPlus size={18} color={colors.primary} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>
            <ScrollView 
              style={styles.searchResults}
              keyboardShouldPersistTaps="handled"
            >
              <DriverSearchResults
                query={searchQuery}
                onAddFriend={handleAddFriend}
                existingFriends={friends}
                colors={colors}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Friend Requests Modal */}
      <Modal
        visible={showRequestsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRequestsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Friend Requests</Text>
              <TouchableOpacity onPress={() => {
                setShowRequestsModal(false);
                setShowSentRequestsModal(false);
              }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {/* Tabs for Received and Sent */}
            <View style={styles.requestsTabs}>
              <TouchableOpacity
                style={[styles.requestTab, { backgroundColor: !showSentRequestsModal ? colors.primary : colors.background }]}
                onPress={() => {
                  setShowSentRequestsModal(false);
                  loadPendingRequests();
                }}
              >
                <Text style={[styles.requestTabText, { color: !showSentRequestsModal ? '#FFFFFF' : colors.text }]}>
                  Received ({pendingRequests.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.requestTab, { backgroundColor: showSentRequestsModal ? colors.primary : colors.background }]}
                onPress={() => {
                  setShowSentRequestsModal(true);
                  loadSentRequests();
                }}
              >
                <Text style={[styles.requestTabText, { color: showSentRequestsModal ? '#FFFFFF' : colors.text }]}>
                  Sent ({sentRequests.length})
                </Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView 
              style={styles.requestsList}
              refreshControl={
                <RefreshControl
                  refreshing={isLoadingRequests || isLoadingSentRequests}
                  onRefresh={() => {
                    loadPendingRequests();
                    loadSentRequests();
                  }}
                  tintColor={colors.primary}
                />
              }
            >
              {showSentRequestsModal ? (
                // Sent Requests
                isLoadingSentRequests ? (
                  <View style={{ padding: 20 }}>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      Loading sent requests...
                    </Text>
                  </View>
                ) : sentRequests.length === 0 ? (
                  <View style={{ padding: 20 }}>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      No sent requests
                    </Text>
                  </View>
                ) : (
                  sentRequests.map((request) => (
                    <View key={request.id} style={[styles.requestItem, { backgroundColor: colors.background }]}>
                      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                        <UserIcon size={24} color="#FFFFFF" />
                      </View>
                      <View style={styles.requestInfo}>
                        <Text style={[styles.requestName, { color: colors.text }]}>
                          {request.username || 'Unknown'}
                        </Text>
                        {request.car_model && (
                          <Text style={[styles.requestCar, { color: colors.textSecondary }]}>
                            {request.car_make} {request.car_model}
                          </Text>
                        )}
                        <Text style={[styles.requestStatus, { color: colors.textSecondary }]}>
                          Pending
                        </Text>
                      </View>
                    </View>
                  ))
                )
              ) : (
                // Received Requests
                isLoadingRequests ? (
                  <View style={{ padding: 20 }}>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      Loading requests...
                    </Text>
                  </View>
                ) : pendingRequests.length === 0 ? (
                  <View style={{ padding: 20 }}>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      No pending requests
                    </Text>
                  </View>
                ) : (
                  pendingRequests.map((request) => (
                    <View key={request.id} style={[styles.requestItem, { backgroundColor: colors.background }]}>
                      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                        <UserIcon size={24} color="#FFFFFF" />
                      </View>
                      <View style={styles.requestInfo}>
                        <Text style={[styles.requestName, { color: colors.text }]}>
                          {request.username || 'Unknown'}
                        </Text>
                        {request.car_model && (
                          <Text style={[styles.requestCar, { color: colors.textSecondary }]}>
                            {request.car_make} {request.car_model}
                          </Text>
                        )}
                      </View>
                      <View style={styles.requestActions}>
                        <TouchableOpacity
                          style={[styles.acceptButton, { backgroundColor: colors.success }]}
                          onPress={() => handleAcceptRequest(request.id)}
                        >
                          <Check size={20} color="#FFFFFF" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.denyButton, { backgroundColor: colors.error }]}
                          onPress={() => handleRejectRequest(request.id)}
                        >
                          <X size={20} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Driver Search Results Component
function DriverSearchResults({ 
  query, 
  onAddFriend, 
  existingFriends,
  colors 
}: { 
  query: string; 
  onAddFriend: (username: string) => void;
  existingFriends: UserProfile[];
  colors: any;
}) {
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const search = async () => {
      if (!query.trim()) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        const results = await searchDrivers(query);
        setSearchResults(results);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    // Use longer debounce for full search results (500ms) since autofill handles quick typing
    const debounce = setTimeout(search, 500);
    return () => clearTimeout(debounce);
  }, [query]);

  if (!query.trim()) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Start typing to search for drivers
        </Text>
      </View>
    );
  }

  if (isSearching) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Searching...
        </Text>
      </View>
    );
  }

  if (searchResults.length === 0) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          No drivers found
        </Text>
      </View>
    );
  }

  return (
    <View>
      {searchResults.map((driver) => {
        const isAlreadyFriend = existingFriends.some(f => f.id === driver.id);
        
        return (
          <TouchableOpacity
            key={driver.id}
            style={[styles.driverItem, { backgroundColor: colors.background }]}
            onPress={() => {
              if (isAlreadyFriend) {
                Alert.alert('Already Friends', `${driver.username} is already your friend`);
              } else {
                onAddFriend(driver.username);
              }
            }}
            disabled={isAlreadyFriend}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <UserIcon size={24} color="#FFFFFF" />
            </View>
            <View style={styles.driverInfo}>
              <Text style={[styles.driverName, { color: colors.text }]}>
                {driver.username}
              </Text>
              {driver.car_make && driver.car_model && (
                <Text style={[styles.driverCar, { color: colors.textSecondary }]}>
                  {driver.car_make} {driver.car_model}
                </Text>
              )}
            </View>
            {isAlreadyFriend ? (
              <Check size={20} color={colors.success} />
            ) : (
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: colors.primary }]}
                onPress={() => onAddFriend(driver.username)}
              >
                <UserPlus size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  requestButton: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    borderRadius: 16,
    marginTop: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#000',
  },
  friendDetails: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
  },
  friendCar: {
    fontSize: 14,
    marginTop: 4,
  },
  eventBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  eventText: {
    fontSize: 12,
    fontWeight: '600',
  },
  favoriteButton: {
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  searchWrapper: {
    marginHorizontal: 20,
    marginBottom: 16,
    position: 'relative',
    zIndex: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
  },
  autofillContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  autofillList: {
    maxHeight: 200,
  },
  autofillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  autofillInfo: {
    flex: 1,
    marginLeft: 12,
  },
  autofillName: {
    fontSize: 15,
    fontWeight: '600',
  },
  autofillCar: {
    fontSize: 12,
    marginTop: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  searchResults: {
    maxHeight: 400,
    paddingHorizontal: 20,
  },
  requestsList: {
    maxHeight: 400,
    paddingHorizontal: 20,
  },
  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  requestInfo: {
    flex: 1,
    marginLeft: 12,
  },
  requestName: {
    fontSize: 16,
    fontWeight: '600',
  },
  requestCar: {
    fontSize: 14,
    marginTop: 4,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  denyButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestsTabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
  },
  requestTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  requestTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  requestStatus: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  driverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  driverInfo: {
    flex: 1,
    marginLeft: 12,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
  },
  driverCar: {
    fontSize: 14,
    marginTop: 4,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

