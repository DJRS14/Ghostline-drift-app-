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
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Users,
  X,
  Search,
  MapPin,
  UserPlus,
  Check,
  User as UserIcon,
  Play,
  Clock,
  Trophy,
  AlertCircle,
  Grid,
  Copy,
  Share2,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  createTeamSession,
  joinTeamSession,
  getFriends,
  searchDrivers,
  getTeamSession,
  getTeamSessionMembers,
  leaveTeamSession,
  setTeamMemberReady,
  getUserTeamSessions,
  completeTeamSession,
  TeamSession,
  TeamMember,
} from '@/services/api';
import { Layout, searchLayouts } from '@/services/layoutStorage';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';

const log = createLogger('TeamTandem');


export default function TeamTandemScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [selectedLayout, setSelectedLayout] = useState<Layout | null>(null);
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [layoutSearchQuery, setLayoutSearchQuery] = useState('');
  const [availableLayouts, setAvailableLayouts] = useState<Layout[]>([]);
  const [isLoadingLayouts, setIsLoadingLayouts] = useState(false);
  const [friends, setFriends] = useState<any[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);
  const [currentSession, setCurrentSession] = useState<TeamSession | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [showGridCheckInModal, setShowGridCheckInModal] = useState(false);
  const [isSettingReady, setIsSettingReady] = useState(false);

  useEffect(() => {
    loadFriends();
    loadUserSessions();
  }, []);

  // Auto-refresh team session members every 3 seconds when session is active
  useEffect(() => {
    if (!currentSession) return;

    const refreshInterval = setInterval(() => {
      loadTeamSession(currentSession.id);
    }, 3000); // Refresh every 3 seconds

    return () => clearInterval(refreshInterval);
  }, [currentSession?.id]);

  const loadUserSessions = async () => {
    try {
      const sessions = await getUserTeamSessions();
      if (sessions.length > 0) {
        // Load the most recent active session
        const activeSession = sessions[0];
        loadTeamSession(activeSession.id);
      }
    } catch (error: any) {
      log.error('Failed to load user sessions', error);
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

  const [isCreatingTeam, setIsCreatingTeam] = useState(false);

  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      Alert.alert('Team Name Required', 'Please enter a team name.');
      return;
    }

    if (!selectedLayout) {
      Alert.alert('Layout Required', 'Please select a layout for the team session.');
      return;
    }

    if (selectedFriends.size === 0) {
      Alert.alert('Team Members Required', 'Please add at least one team member (2-6 total including you).');
      return;
    }

    const totalMembers = selectedFriends.size + 1; // +1 for team lead
    if (totalMembers < 2 || totalMembers > 6) {
      Alert.alert('Invalid Team Size', 'Team must have 2-6 members (including you).');
      return;
    }

    setIsCreatingTeam(true);
    try {
      log.info('Creating team session', { teamName, layout: selectedLayout.name, members: totalMembers });
      const sessionId = await createTeamSession(teamName.trim(), selectedLayout.id);
      log.info('Team session created', { sessionId });

      // Add selected friends to the session
      for (const friendId of selectedFriends) {
        try {
          // Note: In a real app, you'd invite friends and they'd join
          // For now, we'll just create the session with the lead
          // Friends will need to join via session ID or invitation
          log.info('Team session ready for friends to join', { sessionId });
        } catch (err: any) {
          log.warn('Failed to add friend to session', { friendId, error: err });
        }
      }

      Alert.alert(
        'Team Created!',
        `Team "${teamName}" created. Share the session ID with your teammates: ${sessionId.substring(0, 8)}...`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowCreateModal(false);
              setTeamName('');
              setSelectedLayout(null);
              setSelectedFriends(new Set());
              // Load the session
              loadTeamSession(sessionId);
            },
          },
        ]
      );
    } catch (error: any) {
      log.error('Failed to create team session', error);
      Alert.alert('Error', error.message || 'Failed to create team session. Please try again.');
    } finally {
      setIsCreatingTeam(false);
    }
  };

  const [isJoiningTeam, setIsJoiningTeam] = useState(false);

  const handleJoinTeam = async (sessionId: string) => {
    setIsJoiningTeam(true);
    try {
      log.info('Joining team session', { sessionId });
      await joinTeamSession(sessionId);
      log.info('Successfully joined team session', { sessionId });
      
      // Load the session immediately
      await loadTeamSession(sessionId);
      
      Alert.alert(
        'Joined Team!', 
        'You have successfully joined the team session. You can now check in at the grid when ready.',
        [{ text: 'OK', onPress: () => setShowJoinModal(false) }]
      );
    } catch (error: any) {
      log.error('Failed to join team session', error);
      Alert.alert('Error', error.message || 'Failed to join team session.');
    } finally {
      setIsJoiningTeam(false);
    }
  };

  const loadTeamSession = async (sessionId: string) => {
    setIsLoadingSession(true);
    try {
      const session = await getTeamSession(sessionId);
      if (session) {
        setCurrentSession(session);
        const members = await getTeamSessionMembers(sessionId);
        setTeamMembers(members);
      }
    } catch (error: any) {
      log.error('Failed to load team session', error);
    } finally {
      setIsLoadingSession(false);
    }
  };

  const handleToggleFriend = (friendId: string) => {
    setSelectedFriends(prev => {
      const newSet = new Set(prev);
      if (newSet.has(friendId)) {
        newSet.delete(friendId);
      } else {
        const totalMembers = newSet.size + 2; // +1 for lead, +1 for this friend
        if (totalMembers > 6) {
          Alert.alert('Team Full', 'Maximum team size is 6 members.');
          return prev;
        }
        newSet.add(friendId);
      }
      return newSet;
    });
  };

  const handleSearchDrivers = async (query: string) => {
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearchingDrivers(true);
    try {
      const results = await searchDrivers(query);
      setSearchResults(results);
      log.info('Driver search completed', { query, count: results.length });
    } catch (error: any) {
      log.error('Failed to search drivers', error);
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

  const allSelectedUsers = useMemo(() => {
    const users: any[] = [];
    selectedFriends.forEach(friendId => {
      const friend = friends.find(f => f.id === friendId || f.friend_id === friendId);
      if (friend) {
        users.push({
          id: friend.id || friend.friend_id,
          username: friend.username || friend.friend?.username,
        });
      }
    });
    return users;
  }, [selectedFriends, friends]);

  const totalTeamSize = allSelectedUsers.length + 1; // +1 for team lead

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <Text style={[styles.title, { color: colors.text }]}>Team Tandem</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={[styles.headerButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowJoinModal(true)}
          >
            <UserPlus size={20} color="#FFFFFF" />
            <Text style={styles.headerButtonText}>Join</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowCreateModal(true)}
          >
            <Users size={20} color="#FFFFFF" />
            <Text style={styles.headerButtonText}>Create</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {isLoadingSession ? (
          <View style={[styles.loadingContainer, { backgroundColor: colors.surface }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.text }]}>Loading team session...</Text>
          </View>
        ) : currentSession ? (
          <View style={[styles.sessionCard, { backgroundColor: colors.surface }]}>
            <View style={styles.sessionHeader}>
              <Text style={[styles.sessionTitle, { color: colors.text }]}>
                {currentSession.team_name}
              </Text>
              <Text style={[styles.sessionStatus, { color: colors.textSecondary }]}>
                Status: {currentSession.status}
              </Text>
            </View>

            {/* Session ID Display */}
            <View style={[styles.sessionIdCard, { backgroundColor: colors.background }]}>
              <Text style={[styles.sessionIdLabel, { color: colors.textSecondary }]}>Session ID:</Text>
              <View style={styles.sessionIdRow}>
                <Text style={[styles.sessionIdValue, { color: colors.text }]} selectable>
                  {currentSession.id}
                </Text>
                <TouchableOpacity
                  style={[styles.sessionIdButton, { backgroundColor: colors.primary }]}
                  onPress={async () => {
                    try {
                      await Share.share({
                        message: `Join my Team Tandem session!\n\nSession ID: ${currentSession.id}\nTeam: ${currentSession.team_name}\n\nOpen GHOSTLINE and join using this ID.`,
                        title: 'Team Tandem Invite',
                      });
                      log.info('Session ID shared successfully');
                    } catch (error: any) {
                      log.error('Failed to share session ID', error);
                      Alert.alert('Share Error', error?.message || 'Failed to share session ID');
                    }
                  }}
                >
                  <Share2 size={16} color="#FFFFFF" />
                  <Text style={styles.sessionIdButtonText}>Share</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sessionIdButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
                  onPress={() => {
                    // Copy to clipboard (would need Clipboard API)
                    Alert.alert('Session ID', `Session ID: ${currentSession.id}\n\nTap and hold to copy.`);
                  }}
                >
                  <Copy size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.membersSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Team Members ({teamMembers.length}/{currentSession.team_size})
              </Text>
              {teamMembers.map((member) => (
                <View
                  key={member.id}
                  style={[styles.memberItem, { backgroundColor: colors.background }]}
                >
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <UserIcon size={20} color="#FFFFFF" />
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={[styles.memberName, { color: colors.text }]}>
                      {member.user?.username || 'Unknown'}
                      {member.user_id === currentSession.team_lead_id && (
                        <Text style={[styles.leadBadge, { color: colors.primary }]}> (Lead)</Text>
                      )}
                    </Text>
                    <View style={styles.memberStatus}>
                      {member.is_ready ? (
                        <Check size={14} color={colors.success} />
                      ) : (
                        <Clock size={14} color={colors.textSecondary} />
                      )}
                      <Text style={[styles.memberStatusText, { color: colors.textSecondary }]}>
                        {member.is_ready ? 'Ready' : 'Not Ready'}
                      </Text>
                    </View>
                  </View>
                  {member.user_id === user?.id && !member.is_ready && (
                    <TouchableOpacity
                      style={[styles.readyButton, { backgroundColor: colors.primary, opacity: isSettingReady ? 0.5 : 1 }]}
                      onPress={() => setShowGridCheckInModal(true)}
                      disabled={isSettingReady}
                    >
                      {isSettingReady ? (
                        <>
                          <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                          <Text style={styles.readyButtonText}>Checking In...</Text>
                        </>
                      ) : (
                        <>
                          <Grid size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
                          <Text style={styles.readyButtonText}>Head to Grid</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            {currentSession.status === 'ready' && currentSession.team_lead_id === user?.id && (
              <TouchableOpacity
                style={[
                  styles.startButton, 
                  { 
                    backgroundColor: colors.primary,
                    opacity: teamMembers.length > 0 && teamMembers.every(m => m.is_ready) ? 1 : 0.5
                  }
                ]}
                onPress={async () => {
                  // Reload members to ensure we have latest status
                  await loadTeamSession(currentSession.id);
                  
                  const allReady = teamMembers.length > 0 && teamMembers.every(m => m.is_ready);
                  if (!allReady) {
                    const notReadyCount = teamMembers.filter(m => !m.is_ready).length;
                    Alert.alert(
                      'Not All Ready',
                      `${notReadyCount} team member${notReadyCount > 1 ? 's' : ''} still need${notReadyCount > 1 ? '' : 's'} to check in at the grid before starting the session.`,
                      [{ text: 'OK' }]
                    );
                    return;
                  }
                  log.info('Starting team session', { sessionId: currentSession.id, memberCount: teamMembers.length });
                  router.push(`/scoring?teamSessionId=${currentSession.id}`);
                }}
                disabled={teamMembers.length === 0 || !teamMembers.every(m => m.is_ready)}
              >
                <Play size={20} color="#FFFFFF" />
                <Text style={styles.startButtonText}>
                  {teamMembers.length > 0 && teamMembers.every(m => m.is_ready) 
                    ? 'Start Session' 
                    : teamMembers.length === 0
                    ? 'Loading Members...'
                    : `Waiting for ${teamMembers.filter(m => !m.is_ready).length} Member${teamMembers.filter(m => !m.is_ready).length > 1 ? 's' : ''}...`}
                </Text>
              </TouchableOpacity>
            )}

            {currentSession.status === 'running' && (
              <>
                <TouchableOpacity
                  style={[styles.startButton, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    router.push(`/scoring?teamSessionId=${currentSession.id}`);
                  }}
                >
                  <Text style={styles.startButtonText}>Continue Run</Text>
                </TouchableOpacity>
                {currentSession.team_lead_id === user?.id && (
                  <TouchableOpacity
                    style={[styles.startButton, { backgroundColor: colors.success, marginTop: 8 }]}
                    onPress={async () => {
                      try {
                        await completeTeamSession(currentSession.id);
                        router.push(`/team-results?sessionId=${currentSession.id}`);
                      } catch (error: any) {
                        Alert.alert('Error', error.message || 'Failed to complete team session.');
                      }
                    }}
                  >
                    <Trophy size={20} color="#FFFFFF" />
                    <Text style={styles.startButtonText}>View Results</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            {currentSession.status === 'results' && (
              <TouchableOpacity
                style={[styles.startButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  router.push(`/team-results?sessionId=${currentSession.id}`);
                }}
              >
                <Trophy size={20} color="#FFFFFF" />
                <Text style={styles.startButtonText}>View Results</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Users size={48} color={colors.textSecondary} strokeWidth={2} />
            <Text style={[styles.emptyText, { color: colors.text }]}>No Active Team Session</Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Create a new team or join an existing one to start team tandem drifting!
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Create Team Modal */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Create Team</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Team Name"
              placeholderTextColor={colors.textSecondary}
              value={teamName}
              onChangeText={setTeamName}
            />

            <TouchableOpacity
              style={[styles.layoutSelector, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={() => setShowLayoutModal(true)}
            >
              <MapPin size={20} color={colors.primary} />
              <Text style={[styles.layoutSelectorText, { color: selectedLayout ? colors.text : colors.textSecondary }]}>
                {selectedLayout ? selectedLayout.name : 'Select Layout (Required)'}
              </Text>
              <Search size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.friendsSection}>
              <View style={styles.friendsHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Add Team Members ({totalTeamSize}/6)
                </Text>
                <TouchableOpacity
                  style={[styles.searchButton, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setShowSearchModal(true);
                  }}
                >
                  <UserPlus size={16} color="#FFFFFF" />
                  <Text style={styles.searchButtonText}>Invite Members</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.friendsList} nestedScrollEnabled>
                {friends.map((friend) => {
                  const friendId = friend.id || friend.friend_id;
                  const isSelected = selectedFriends.has(friendId);
                  return (
                    <TouchableOpacity
                      key={friendId}
                      style={[
                        styles.friendItem,
                        { backgroundColor: isSelected ? colors.primary : colors.background }
                      ]}
                      onPress={() => handleToggleFriend(friendId)}
                    >
                      <View style={[styles.avatar, { backgroundColor: isSelected ? '#FFFFFF' : colors.primary }]}>
                        <UserIcon size={16} color={isSelected ? colors.primary : '#FFFFFF'} />
                      </View>
                      <Text style={[styles.friendName, { color: isSelected ? '#FFFFFF' : colors.text }]}>
                        {friend.username || friend.friend?.username}
                      </Text>
                      {isSelected && <Check size={20} color="#FFFFFF" />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {allSelectedUsers.length > 0 && (
                <View style={styles.selectedSection}>
                  <Text style={[styles.selectedTitle, { color: colors.text }]}>Selected:</Text>
                  <View style={styles.selectedTags}>
                    {allSelectedUsers.map((u) => (
                      <View key={u.id} style={[styles.tag, { backgroundColor: colors.primary }]}>
                        <Text style={styles.tagText}>{u.username}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.createButton,
                { backgroundColor: colors.primary, opacity: (teamName.trim() && selectedLayout && totalTeamSize >= 2 && !isCreatingTeam) ? 1 : 0.5 }
              ]}
              onPress={handleCreateTeam}
              disabled={!teamName.trim() || !selectedLayout || totalTeamSize < 2 || isCreatingTeam}
            >
              {isCreatingTeam ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.createButtonText}>Creating...</Text>
                </>
              ) : (
                <Text style={styles.createButtonText}>Create Team</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Join Team Modal */}
      <Modal
        visible={showJoinModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowJoinModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Join Team</Text>
              <TouchableOpacity onPress={() => setShowJoinModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
              Enter the team session ID to join
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Session ID"
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            <TouchableOpacity
              style={[styles.joinButton, { backgroundColor: colors.primary, opacity: isJoiningTeam ? 0.5 : 1 }]}
              onPress={() => {
                if (searchQuery.trim()) {
                  handleJoinTeam(searchQuery.trim());
                } else {
                  Alert.alert('Session ID Required', 'Please enter a session ID.');
                }
              }}
              disabled={isJoiningTeam}
            >
              {isJoiningTeam ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.joinButtonText}>Joining...</Text>
                </>
              ) : (
                <Text style={styles.joinButtonText}>Join Team</Text>
              )}
            </TouchableOpacity>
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

            <TextInput
              style={[styles.searchInput, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Search layouts..."
              placeholderTextColor={colors.textSecondary}
              value={layoutSearchQuery}
              onChangeText={setLayoutSearchQuery}
            />

            <ScrollView style={styles.searchResults}>
              {isLoadingLayouts ? (
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading layouts...</Text>
              ) : availableLayouts.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No layouts found</Text>
              ) : (
                availableLayouts.map((layout) => (
                  <TouchableOpacity
                    key={layout.id}
                    style={[
                      styles.layoutItem,
                      {
                        backgroundColor: selectedLayout?.id === layout.id ? colors.primary : colors.background,
                      }
                    ]}
                    onPress={() => {
                      setSelectedLayout(layout);
                      setShowLayoutModal(false);
                    }}
                  >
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
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Driver Search Modal */}
      <Modal
        visible={showSearchModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSearchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Search Drivers</Text>
              <TouchableOpacity onPress={() => setShowSearchModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.searchInput, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="Search by name..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                handleSearchDrivers(text);
              }}
            />

            <ScrollView style={styles.searchResults}>
              {isSearchingDrivers ? (
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Searching...</Text>
              ) : searchResults.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  {searchQuery.length >= 2 ? 'No drivers found' : 'Start typing to search'}
                </Text>
              ) : (
                searchResults.map((driver) => {
                  const driverId = driver.id;
                  const isSelected = selectedFriends.has(driverId);
                  const isFriend = friends.some(f => (f.id || f.friend_id) === driverId);
                  return (
                    <TouchableOpacity
                      key={driverId}
                      style={[
                        styles.driverItem,
                        { backgroundColor: isSelected ? colors.primary : colors.background }
                      ]}
                      onPress={() => {
                        if (!isFriend) {
                          // Add to friends first or just add to selection
                          handleToggleFriend(driverId);
                        } else {
                          handleToggleFriend(driverId);
                        }
                      }}
                    >
                      <View style={[styles.avatar, { backgroundColor: isSelected ? '#FFFFFF' : colors.primary }]}>
                        <UserIcon size={16} color={isSelected ? colors.primary : '#FFFFFF'} />
                      </View>
                      <Text style={[styles.driverName, { color: isSelected ? '#FFFFFF' : colors.text }]}>
                        {driver.username}
                      </Text>
                      {isSelected && <Check size={20} color="#FFFFFF" />}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Grid Check-In Modal */}
      <Modal
        visible={showGridCheckInModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGridCheckInModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Head to Grid</Text>
              <TouchableOpacity onPress={() => setShowGridCheckInModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
              Confirm you're at the grid and ready to start the team tandem run.
            </Text>
            {currentSession && (
              <View style={[styles.gridCheckInInfo, { backgroundColor: colors.background }]}>
                <Text style={[styles.gridCheckInText, { color: colors.text }]}>
                  ✓ All team members should be at the grid{'\n'}
                  ✓ Layout: {currentSession.track_id || 'Not selected'}{'\n'}
                  ✓ Team: {currentSession.team_name || 'Team'}{'\n'}
                  ✓ Members: {teamMembers.length}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.gridCheckInButton, { backgroundColor: colors.primary, opacity: isSettingReady ? 0.5 : 1 }]}
              onPress={async () => {
                if (!currentSession) {
                  Alert.alert('Error', 'No active team session');
                  return;
                }
                
                setIsSettingReady(true);
                try {
                  log.info('Setting team member ready status', { sessionId: currentSession.id, userId: user?.id });
                  await setTeamMemberReady(currentSession.id, true);
                  log.info('Team member ready status set successfully');
                  
                  // Reload session to get updated member status
                  await loadTeamSession(currentSession.id);
                  
                  setShowGridCheckInModal(false);
                  Alert.alert(
                    'Checked In!', 
                    'You\'re checked in at the grid! Wait for all team members to check in, then the team lead can start the session.',
                    [{ text: 'OK' }]
                  );
                } catch (error: any) {
                  log.error('Failed to set ready status', error);
                  Alert.alert('Error', error?.message || 'Failed to check in. Please try again.');
                } finally {
                  setIsSettingReady(false);
                }
              }}
              disabled={isSettingReady}
            >
              {isSettingReady ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.gridCheckInButtonText}>Checking In...</Text>
                </>
              ) : (
                <>
                  <Check size={20} color="#FFFFFF" />
                  <Text style={styles.gridCheckInButtonText}>Check In at Grid</Text>
                </>
              )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
  },
  emptyState: {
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
  sessionCard: {
    padding: 20,
    borderRadius: 12,
  },
  sessionHeader: {
    marginBottom: 20,
  },
  sessionTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  sessionStatus: {
    fontSize: 14,
  },
  sessionIdCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    marginTop: 12,
  },
  sessionIdLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  sessionIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionIdValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  sessionIdButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sessionIdButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  membersSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  leadBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  memberStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberStatusText: {
    fontSize: 12,
  },
  readyButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  readyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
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
    maxHeight: '90%',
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
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 12,
  },
  layoutSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  layoutSelectorText: {
    flex: 1,
    fontSize: 14,
  },
  friendsSection: {
    marginBottom: 20,
  },
  friendsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  friendsList: {
    maxHeight: 200,
    marginBottom: 12,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  friendName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  selectedSection: {
    marginTop: 12,
  },
  selectedTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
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
  loadingContainer: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  layoutItem: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  layoutName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  layoutEvent: {
    fontSize: 12,
  },
  driverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  driverName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  gridCheckInInfo: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  gridCheckInText: {
    fontSize: 14,
    lineHeight: 22,
  },
  gridCheckInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    width: '100%',
  },
  gridCheckInButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

