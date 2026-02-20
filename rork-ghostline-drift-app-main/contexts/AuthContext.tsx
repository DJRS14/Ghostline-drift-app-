import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/utils/supabase';
import { signIn, signUp, signOut, getCurrentUserProfile, updateProfile as updateProfileAPI, UserProfile } from '@/services/api';

export interface User {
  id: string;
  username: string;
  email: string;
  profilePicture?: string;
  hasActiveSubscription: boolean;
  carMake?: string;
  carModel?: string;
  carModifications?: string;
  friends: string[];
  bookmarkedEvents: string[];
  current_status?: 'drifting' | 'event_selection';
  current_event_id?: string;
}

const STORAGE_KEY_USER = '@ghostline_user';
const STORAGE_KEY_THEME = '@ghostline_theme';

// Check if Supabase is configured
// Since we have the URL hardcoded in utils/supabase.ts, we'll always use Supabase
const isSupabaseConfigured = () => {
  // Check if Supabase URL is set (either from env or hardcoded)
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://ughnnvfmunsusonselqe.supabase.co';
  return url && url !== 'YOUR_SUPABASE_URL_HERE' && url.startsWith('http');
};

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const useSupabase = isSupabaseConfigured();
  
  // Debug: Log Supabase connection status
  useEffect(() => {
    console.log('🔌 Supabase connection:', useSupabase ? 'ENABLED' : 'DISABLED');
    if (useSupabase) {
      console.log('📡 Supabase URL:', process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://ughnnvfmunsusonselqe.supabase.co');
    }
  }, [useSupabase]);

  useEffect(() => {
    if (useSupabase) {
      // Set up Supabase auth state listener
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event: any, session: any) => {
        if (session?.user) {
          try {
            await loadUserFromSupabase();
          } catch (error: any) {
            // Handle network errors gracefully
            if (error?.message?.includes('Network') || error?.message?.includes('network')) {
              console.warn('⚠️ Network error in auth state change, using cached data');
            } else {
              console.error('Error in auth state change:', error);
            }
          }
        } else {
          setUser(null);
        }
      });

      // Load initial user (with error handling)
      loadUserFromSupabase().catch((error: any) => {
        // Network errors are already handled in loadUserFromSupabase
        if (!error?.message?.includes('Network') && !error?.message?.includes('network')) {
          console.error('Unexpected error loading user:', error);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      // Fallback to mock auth
      loadUserData();
    }
    loadTheme();
  }, [useSupabase]);

  const loadUserFromSupabase = async () => {
    try {
      setIsLoading(true);
      
      // Try to load from cache first
      try {
        const cachedUser = await AsyncStorage.getItem(STORAGE_KEY_USER);
        if (cachedUser) {
          const userData = JSON.parse(cachedUser);
          setUser(userData);
          // Don't set isLoading to false yet, continue to try network request
        }
      } catch (cacheError) {
        // Ignore cache errors, continue to network request
      }
      
      // Try to fetch from Supabase
      try {
        const profile = await getCurrentUserProfile();
        if (profile) {
          const userData: User = {
            id: profile.id,
            username: profile.username,
            email: profile.email,
            profilePicture: profile.profile_picture,
            hasActiveSubscription: profile.has_active_subscription,
            carMake: profile.car_make,
            carModel: profile.car_model,
            carModifications: profile.car_modifications,
            friends: [], // Will be loaded separately
            bookmarkedEvents: [],
            current_status: profile.current_status,
            current_event_id: profile.current_event_id,
          };
          setUser(userData);
          // Also save to AsyncStorage for offline access
          await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
        } else {
          setUser(null);
        }
      } catch (networkError: any) {
        // Handle network errors gracefully
        const errorMessage = networkError?.message || String(networkError);
        if (errorMessage.includes('Network request failed') || 
            errorMessage.includes('fetch') ||
            errorMessage.includes('network')) {
          console.warn('⚠️ Network request failed, using cached user data if available');
          // Keep cached user if available, otherwise set to null
          if (!user) {
            setUser(null);
          }
        } else {
          // Other errors (auth, etc.)
          console.error('Failed to load user from Supabase:', networkError);
          setUser(null);
        }
      }
    } catch (error) {
      console.error('Unexpected error loading user:', error);
      // Try to load from cache as fallback
      try {
        const cachedUser = await AsyncStorage.getItem(STORAGE_KEY_USER);
        if (cachedUser) {
          setUser(JSON.parse(cachedUser));
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEY_USER);
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = useCallback(async () => {
    if (!user) return;
    
    try {
      const profile = await getCurrentUserProfile();
      if (profile) {
        const userData: User = {
          id: profile.id,
          username: profile.username,
          email: profile.email,
          profilePicture: profile.profile_picture,
          hasActiveSubscription: profile.has_active_subscription,
          carMake: profile.car_make,
          carModel: profile.car_model,
          carModifications: profile.car_modifications,
          friends: user.friends || [],
          bookmarkedEvents: user.bookmarkedEvents || [],
          current_status: profile.current_status,
          current_event_id: profile.current_event_id,
        };
        setUser(userData);
        await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }, [user]);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(STORAGE_KEY_THEME);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
      }
    } catch (error) {
      console.error('Failed to load theme:', error);
    }
  };

  const login = useCallback(async (email: string, password: string) => {
    if (useSupabase) {
      try {
        const { user: authUser, profile } = await signIn(email, password);
        const userData: User = {
          id: profile.id,
          username: profile.username,
          email: profile.email,
          profilePicture: profile.profile_picture,
          hasActiveSubscription: profile.has_active_subscription,
          carMake: profile.car_make,
          carModel: profile.car_model,
          carModifications: profile.car_modifications,
          friends: [],
          bookmarkedEvents: [],
        };
        setUser(userData);
        await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
      } catch (error: any) {
        console.error('Login error:', error);
        
        // Extract error message - handle different error formats
        const errorMessage = error?.message || 
                            error?.toString() || 
                            String(error) || 
                            'Login failed. Please check your credentials and try again.';
        
        // Check if it's a network error (comprehensive check)
        const errorName = error?.name || error?.constructor?.name || '';
        const errorStr = errorMessage.toLowerCase();
        const isNetwork = 
          errorName === 'AuthRetryableFetchError' ||
          errorName.includes('RetryableFetch') ||
          errorName.includes('FetchError') ||
          errorStr.includes('network request failed') ||
          errorStr.includes('network error') ||
          errorStr.includes('fetch') ||
          errorStr.includes('network') ||
          errorStr.includes('connection') ||
          errorStr.includes('timeout') ||
          errorStr.includes('offline');
        
        if (isNetwork) {
          throw new Error('Network error: Please check your internet connection and try again.');
        }
        
        // For other errors, use the original message or a generic one
        throw new Error(errorMessage);
      }
    } else {
      // Mock login (for development)
      const isPro = email.toLowerCase() === 'pro@ghostline.com';
      const mockUser: User = {
        id: isPro ? 'pro-1' : '1',
        username: isPro ? 'ProMember' : 'DriftKing',
        email,
        hasActiveSubscription: isPro,
        friends: [],
        bookmarkedEvents: [],
      };
      await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(mockUser));
      setUser(mockUser);
    }
  }, [useSupabase]);

  const signup = useCallback(async (username: string, email: string, password: string) => {
    console.log('📝 Signup attempt:', { username, email, useSupabase });
    if (useSupabase) {
      try {
        console.log('✅ Using Supabase for signup...');
        const { user: authUser, profile } = await signUp(email, password, username);
        console.log('✅ Signup successful:', { userId: authUser.id, profileId: profile.id });
        const userData: User = {
          id: profile.id,
          username: profile.username,
          email: profile.email,
          profilePicture: profile.profile_picture,
          hasActiveSubscription: profile.has_active_subscription,
          carMake: profile.car_make,
          carModel: profile.car_model,
          carModifications: profile.car_modifications,
          friends: [],
          bookmarkedEvents: [],
        };
        setUser(userData);
        await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
      } catch (error: any) {
        console.error('❌ Signup error:', error);
        
        // Check if it's a network error
        const isNetwork = error?.name === 'AuthRetryableFetchError' || 
                         error?.constructor?.name === 'AuthRetryableFetchError' ||
                         error?.message?.includes('Network request failed') ||
                         error?.message?.includes('Network error') ||
                         error?.message?.includes('fetch') ||
                         error?.message?.includes('network');
        
        if (isNetwork) {
          throw new Error('Network error: Please check your internet connection and try again.');
        }
        
        // For other errors, use the original message or a generic one
        const errorMessage = error?.message || String(error) || 'Signup failed. Please try again.';
        throw new Error(errorMessage);
      }
    } else {
      console.log('⚠️ Using mock auth (Supabase not configured)');
      // Mock signup (for development)
      const mockUser: User = {
        id: Date.now().toString(),
        username,
        email,
        hasActiveSubscription: false,
        friends: [],
        bookmarkedEvents: [],
      };
      await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(mockUser));
      setUser(mockUser);
    }
  }, [useSupabase]);

  const logout = useCallback(async () => {
    if (useSupabase) {
      try {
        await signOut();
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    await AsyncStorage.removeItem(STORAGE_KEY_USER);
    setUser(null);
  }, [useSupabase]);

  const updateSubscription = useCallback(async (hasSubscription: boolean) => {
    if (!user) {
      console.error('Cannot update subscription: No user logged in');
      return;
    }
    
    console.log('🔄 Updating subscription:', hasSubscription, 'for user:', user.id);
    
    if (useSupabase) {
      try {
        // Update in Supabase
        const subscriptionExpiresAt = hasSubscription 
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days from now
          : undefined;
        
        console.log('📡 Calling updateProfileAPI with:', { has_active_subscription: hasSubscription });
        const updatedProfile = await updateProfileAPI({ 
          has_active_subscription: hasSubscription,
          subscription_expires_at: subscriptionExpiresAt,
        });
        
        console.log('✅ Profile updated in Supabase:', updatedProfile);
        
        // Update local state with the returned profile data
        if (updatedProfile) {
          const updatedUser: User = {
            id: updatedProfile.id,
            username: updatedProfile.username,
            email: updatedProfile.email,
            profilePicture: updatedProfile.profile_picture,
            hasActiveSubscription: updatedProfile.has_active_subscription,
            carMake: updatedProfile.car_make,
            carModel: updatedProfile.car_model,
            carModifications: updatedProfile.car_modifications,
            friends: user.friends || [],
            bookmarkedEvents: user.bookmarkedEvents || [],
          };
          setUser(updatedUser);
          await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updatedUser));
          console.log('✅ Local state updated. User subscription status:', updatedUser.hasActiveSubscription);
        } else {
          // Fallback: update with the value we set
          const updatedUser = { 
            ...user, 
            hasActiveSubscription: hasSubscription 
          };
          setUser(updatedUser);
          await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updatedUser));
          console.log('✅ Local state updated (fallback). User subscription status:', updatedUser.hasActiveSubscription);
        }
        
        console.log('✅ Subscription update complete!');
      } catch (error: any) {
        console.error('❌ Failed to update subscription:', error);
        console.error('❌ Error details:', JSON.stringify(error, null, 2));
        throw new Error(error?.message || 'Failed to update subscription');
      }
    } else {
      // Mock update
      const updatedUser = { ...user, hasActiveSubscription: hasSubscription };
      await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updatedUser));
      setUser(updatedUser);
      console.log('✅ Subscription updated (mock):', hasSubscription);
    }
  }, [user, useSupabase]);

  const updateProfile = useCallback(async (updates: Partial<User>) => {
    if (!user) {
      console.error('Cannot update profile: No user logged in');
      throw new Error('No user logged in');
    }
    
    if (!updates || Object.keys(updates).length === 0) {
      console.warn('No updates provided to updateProfile');
      return;
    }
    
    if (useSupabase) {
      try {
        const profileUpdates: Partial<UserProfile> = {};
        if (updates.username) {
          if (updates.username.trim().length === 0) {
            throw new Error('Username cannot be empty');
          }
          profileUpdates.username = updates.username.trim();
        }
        if (updates.profilePicture) profileUpdates.profile_picture = updates.profilePicture || undefined;
        if (updates.carMake) profileUpdates.car_make = updates.carMake;
        if (updates.carModel) profileUpdates.car_model = updates.carModel;
        if (updates.carModifications) profileUpdates.car_modifications = updates.carModifications;
        
        if (Object.keys(profileUpdates).length === 0) {
          console.warn('No valid profile updates to apply');
          return;
        }
        
        await updateProfileAPI(profileUpdates);
        const updatedUser = { ...user, ...updates };
        setUser(updatedUser);
        
        try {
          await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updatedUser));
        } catch (storageError: any) {
          console.error('Failed to save updated profile to AsyncStorage:', storageError);
          // Continue - user is updated in memory
        }
      } catch (error: any) {
        console.error('Failed to update profile:', error);
        throw error instanceof Error ? error : new Error('Failed to update profile');
      }
    } else {
      // Mock update
      try {
        const updatedUser = { ...user, ...updates };
        await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updatedUser));
        setUser(updatedUser);
      } catch (error: any) {
        console.error('Failed to update profile (mock):', error);
        throw new Error('Failed to update profile');
      }
    }
  }, [user, useSupabase]);

  const toggleTheme = useCallback(async () => {
    try {
      const newTheme = theme === 'light' ? 'dark' : 'light';
      setTheme(newTheme);
      
      try {
        await AsyncStorage.setItem(STORAGE_KEY_THEME, newTheme);
      } catch (storageError: any) {
        console.error('Failed to save theme to AsyncStorage:', storageError);
        // Continue - theme is updated in memory
      }
    } catch (error: any) {
      console.error('Failed to toggle theme:', error);
      // Don't throw - theme toggle is not critical
    }
  }, [theme]);

  return useMemo(() => ({
    user,
    isLoading,
    theme,
    setTheme,
    login,
    signup,
    logout,
    updateSubscription,
    updateProfile,
    toggleTheme,
    refreshUser,
  }), [user, isLoading, theme, login, signup, logout, updateSubscription, updateProfile, toggleTheme, refreshUser]);
});
