import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Star,
  User,
  Car,
  X,
  Trash2,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { UserProfile, removeFriend, getFriends } from '@/services/api';

export default function FriendProfileScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ friendId: string }>();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(24);

  const [friendProfile, setFriendProfile] = useState<UserProfile | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.friendId) {
      loadFriendProfile();
    } else {
      setError('Friend ID is missing');
      setLoading(false);
    }
  }, [params.friendId]);

  const loadFriendProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Validation: Check if friendId is provided
      if (!params.friendId || typeof params.friendId !== 'string' || params.friendId.trim().length === 0) {
        setError('Friend ID is required');
        setLoading(false);
        return;
      }
      
      // Get friend from friends list (ensures they're actually a friend)
      const friends = await getFriends();
      const friend = friends.find(f => f.id === params.friendId);
      
      if (friend) {
        setFriendProfile(friend);
      } else {
        // Friend not found in friends list - they must be a friend to view profile
        setError('You must be friends to view this profile. Add them as a friend first.');
      }
    } catch (error: any) {
      console.error('Failed to load friend profile:', error);
      setError(error?.message || 'Failed to load friend profile');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = () => {
    setIsFavorite(!isFavorite);
    // TODO: Persist favorite status to user profile
  };

  const handleRemoveFriend = () => {
    if (!friendProfile) return;

    Alert.alert(
      'Remove Friend',
      `Are you sure you want to remove ${friendProfile.username} from your friends list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeFriend(friendProfile.id);
              Alert.alert('Friend Removed', `${friendProfile.username} has been removed from your friends list.`);
              router.back();
            } catch (error: any) {
              Alert.alert('Error', error?.message || 'Failed to remove friend');
            }
          },
        },
      ]
    );
  };

  // Use friend profile data or fallback to params
  const paramsAny = params as any;
  const friendUsername = friendProfile?.username || paramsAny?.username || 'Friend';
  const friendCarMake = friendProfile?.car_make || paramsAny?.carMake;
  const friendCarModel = friendProfile?.car_model || paramsAny?.carModel;
  const friendCarMods = friendProfile?.car_modifications || paramsAny?.carMods;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading...</Text>
      </View>
    );
  }

  if (error && !friendProfile) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Friend Profile</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
          <Text style={[styles.emptyText, { color: colors.error }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={loadFriendProfile}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Friend Profile</Text>
        <TouchableOpacity
          onPress={handleToggleFavorite}
          style={styles.favoriteHeaderButton}
        >
          <Star
            size={24}
            color={isFavorite ? colors.warning : colors.textSecondary}
            fill={isFavorite ? colors.warning : 'none'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Picture */}
        <View style={[styles.profileSection, { backgroundColor: colors.surface }]}>
          <View style={[styles.avatarContainer, { backgroundColor: colors.primary }]}>
            {friendProfile?.profile_picture ? (
              <Image
                source={{ uri: friendProfile.profile_picture }}
                style={styles.avatarImage}
              />
            ) : (
              <User size={48} color="#FFFFFF" />
            )}
          </View>
          <Text style={[styles.username, { color: colors.text }]}>
            {friendUsername}
          </Text>
        </View>

        {/* Car Build Info */}
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Car size={24} color={colors.primary} strokeWidth={2} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Car Build</Text>
          </View>

          {friendCarMake || friendCarModel ? (
            <View style={styles.carInfo}>
              {friendCarMake && (
                <View style={styles.carInfoRow}>
                  <Text style={[styles.carInfoLabel, { color: colors.textSecondary }]}>Make:</Text>
                  <Text style={[styles.carInfoValue, { color: colors.text }]}>{friendCarMake}</Text>
                </View>
              )}
              {friendCarModel && (
                <View style={styles.carInfoRow}>
                  <Text style={[styles.carInfoLabel, { color: colors.textSecondary }]}>Model:</Text>
                  <Text style={[styles.carInfoValue, { color: colors.text }]}>{friendCarModel}</Text>
                </View>
              )}
              {friendCarMods && (
                <View style={styles.carInfoRow}>
                  <Text style={[styles.carInfoLabel, { color: colors.textSecondary }]}>Modifications:</Text>
                  <Text style={[styles.carInfoValue, { color: colors.text }]}>{friendCarMods}</Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No car build information available
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Remove Friend Button */}
      <View style={[styles.bottomActions, { paddingBottom: insets.bottom + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity
          style={[styles.removeButton, { backgroundColor: colors.error }]}
          onPress={handleRemoveFriend}
        >
          <Trash2 size={20} color="#FFFFFF" />
          <Text style={styles.removeButtonText}>Remove Friend</Text>
        </TouchableOpacity>
      </View>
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
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  favoriteHeaderButton: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  profileSection: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
    marginBottom: 16,
  },
  avatarContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  username: {
    fontSize: 24,
    fontWeight: '700',
  },
  section: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  carInfo: {
    gap: 12,
  },
  carInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  carInfoLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  carInfoValue: {
    fontSize: 16,
    flex: 1,
    textAlign: 'right',
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 16,
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 100,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    borderRadius: 16,
    margin: 24,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingTop: 16,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
  },
  removeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

