import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, Image, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { 
  LogOut, 
  Moon, 
  Sun, 
  Car, 
  Users, 
  Crown,
  ChevronRight,
  Edit,
  Calendar,
  Share2,
  X,
  Camera,
  Image as ImageIcon,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateProfile, uploadProfilePicture } from '@/services/api';
import { createLogger } from '@/utils/logger';
import { validateUsername, validateAndLog } from '@/utils/validation';

const log = createLogger('Profile');

export default function ProfileScreen() {
  const { user, logout, theme, toggleTheme } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];

  const [showEditUsername, setShowEditUsername] = useState(false);
  const [newUsername, setNewUsername] = useState(user?.username || '');
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleEditProfilePicture = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permission.');
        return;
      }

      Alert.alert(
        'Change Profile Picture',
        'Choose a source',
        [
          {
            text: 'Camera',
            onPress: async () => {
              try {
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                  Alert.alert('Permission Required', 'Please grant camera permission.');
                  return;
                }
                const result = await ImagePicker.launchCameraAsync({
                  allowsEditing: true,
                  aspect: [1, 1],
                  quality: 0.8,
                });
                if (!result.canceled && result.assets[0]) {
                  await uploadAndUpdateProfilePicture(result.assets[0].uri);
                }
              } catch (error: any) {
                log.error('Failed to take photo', error);
                Alert.alert('Error', error?.message || 'Failed to take photo');
              }
            },
          },
          {
            text: 'Gallery',
            onPress: async () => {
              try {
                const result = await ImagePicker.launchImageLibraryAsync({
                  mediaTypes: ImagePicker.MediaTypeOptions.Images,
                  allowsEditing: true,
                  aspect: [1, 1],
                  quality: 0.8,
                });
                if (!result.canceled && result.assets[0]) {
                  await uploadAndUpdateProfilePicture(result.assets[0].uri);
                }
              } catch (error: any) {
                log.error('Failed to pick image', error);
                Alert.alert('Error', error?.message || 'Failed to pick image');
              }
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } catch (error: any) {
      log.error('Failed to edit profile picture', error);
      Alert.alert('Error', error?.message || 'Failed to update profile picture');
    }
  };

  const uploadAndUpdateProfilePicture = async (imageUri: string) => {
    setIsUploadingPicture(true);
    try {
      log.info('Uploading profile picture');
      const imageUrl = await uploadProfilePicture(imageUri);
      log.info('Profile picture uploaded, updating profile', { url: imageUrl });
      
      await updateProfile({ profile_picture: imageUrl });
      log.info('Profile picture updated successfully');
      Alert.alert('Success', 'Profile picture updated successfully!');
    } catch (error: any) {
      log.error('Failed to upload profile picture', error);
      Alert.alert('Error', error?.message || 'Failed to upload profile picture');
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const handleSaveUsername = async () => {
    setUsernameError(null);
    
    // Validate username
    const usernameValidation = validateUsername(newUsername.trim());
    if (!validateAndLog(usernameValidation, 'profile username')) {
      setUsernameError(usernameValidation.error || null);
      return;
    }

    if (newUsername.trim() === user?.username) {
      setShowEditUsername(false);
      return;
    }

    setIsSavingUsername(true);
    try {
      log.info('Updating username', { newUsername: newUsername.trim() });
      await updateProfile({ username: newUsername.trim() });
      log.info('Username updated successfully');
      setShowEditUsername(false);
      Alert.alert('Success', 'Username updated successfully!');
      // User data will be refreshed on next app state change or navigation
    } catch (error: any) {
      log.error('Failed to update username', error);
      setUsernameError(error?.message || 'Failed to update username');
      Alert.alert('Error', error?.message || 'Failed to update username');
    } finally {
      setIsSavingUsername(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16, paddingTop: 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.profileCard, { backgroundColor: colors.surface }]}>
              <TouchableOpacity
            style={styles.avatarContainer}
            onPress={handleEditProfilePicture}
            disabled={isUploadingPicture}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              {user?.profilePicture ? (
                <Image source={{ uri: user.profilePicture }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>
                  {user?.username?.charAt(0).toUpperCase() || 'D'}
                </Text>
              )}
            </View>
            <View style={[styles.editAvatarBadge, { backgroundColor: colors.primary }]}>
              <Camera size={12} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <View style={styles.usernameRow}>
            <Text style={[styles.username, { color: colors.text }]}>
              {user?.username || 'Driver'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setNewUsername(user?.username || '');
                setShowEditUsername(true);
              }}
              style={styles.editUsernameButton}
            >
              <Edit size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.email, { color: colors.textSecondary }]}>
            {user?.email}
          </Text>
          {user?.hasActiveSubscription && (
            <View style={[styles.premiumBadge, { backgroundColor: colors.primary }]}>
              <Crown size={14} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.premiumText}>Premium Member</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            SETTINGS
          </Text>
          
          <TouchableOpacity
            style={[styles.menuItem, { backgroundColor: colors.surface }]}
            onPress={toggleTheme}
          >
            {theme === 'dark' ? (
              <Moon size={22} color={colors.text} strokeWidth={2} />
            ) : (
              <Sun size={22} color={colors.text} strokeWidth={2} />
            )}
            <Text style={[styles.menuText, { color: colors.text }]}>
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </Text>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, { backgroundColor: colors.surface }]}
            onPress={() => router.push({ pathname: '/car-build' as any })}
          >
            <Car size={22} color={colors.text} strokeWidth={2} />
            <Text style={[styles.menuText, { color: colors.text }]}>
              My Car Build
            </Text>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, { backgroundColor: colors.surface }]}
            onPress={() => router.push({ pathname: '/my-events' as any })}
          >
            <Calendar size={22} color={colors.text} strokeWidth={2} />
            <Text style={[styles.menuText, { color: colors.text }]}>
              My Events
            </Text>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, { backgroundColor: colors.surface }]}
            onPress={() => router.push({ pathname: '/invite-drivers' as any })}
          >
            <Share2 size={22} color={colors.text} strokeWidth={2} />
            <Text style={[styles.menuText, { color: colors.text }]}>
              Invite Drivers
            </Text>
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            SUBSCRIPTION
          </Text>
          
          {user?.hasActiveSubscription ? (
            <View style={[styles.subscriptionCard, { backgroundColor: colors.surface }]}>
              <Text style={[styles.subscriptionTitle, { color: colors.text }]}>
                Premium Active
              </Text>
              <Text style={[styles.subscriptionText, { color: colors.textSecondary }]}>
                You have full access to all features
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.upgradeButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/subscription')}
            >
              <Crown size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.upgradeButtonText}>Upgrade to Premium</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.logoutButton, { 
              borderColor: colors.error,
              backgroundColor: colors.surface,
            }]}
            onPress={handleLogout}
          >
            <LogOut size={20} color={colors.error} strokeWidth={2} />
            <Text style={[styles.logoutText, { color: colors.error }]}>
              Log Out
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Username Modal */}
      <Modal
        visible={showEditUsername}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditUsername(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Username</Text>
              <TouchableOpacity onPress={() => setShowEditUsername(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[
                styles.usernameInput, 
                { 
                  backgroundColor: colors.background, 
                  color: colors.text, 
                  borderColor: usernameError ? colors.error : colors.border 
                }
              ]}
              placeholder="Enter new username"
              placeholderTextColor={colors.textSecondary}
              value={newUsername}
              onChangeText={(text) => {
                setNewUsername(text);
                if (usernameError) {
                  setUsernameError(null);
                }
              }}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={30}
            />
            {usernameError && (
              <Text style={[styles.errorText, { color: colors.error }]}>{usernameError}</Text>
            )}
            <Text style={[styles.charCount, { color: colors.textSecondary }]}>
              {newUsername.length}/30 characters
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                onPress={() => setShowEditUsername(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={handleSaveUsername}
                disabled={isSavingUsername || !newUsername.trim()}
              >
                <Text style={styles.modalButtonText}>
                  {isSavingUsername ? 'Saving...' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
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
  scrollContent: {
    paddingHorizontal: 24,
  },
  profileCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
  },
  username: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    marginBottom: 12,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  premiumText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  subscriptionCard: {
    padding: 20,
    borderRadius: 12,
  },
  subscriptionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  subscriptionText: {
    fontSize: 14,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginTop: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000',
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  editUsernameButton: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    padding: 24,
    borderRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  usernameInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
    color: '#EF4444',
  },
  charCount: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
});
