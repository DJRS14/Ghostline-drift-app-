/**
 * API Service Layer
 * Handles all Supabase API calls for the app
 */

import { supabase } from '@/utils/supabase';
import { StoredRun } from './runStorage';
import { RunResult } from '@/hooks/useTelemetryRecording';
import { createLogger } from '@/utils/logger';
import {
  validateEmail,
  validatePassword,
  validateUsername,
  validateUUID,
  validateStatus,
  validateBattleType,
  validateLeaderboardType,
  validateScoringMode,
  validateScore,
  validateLayoutName,
  validateCarYear,
  validateCarMakeModel,
  validateImageUri,
  validateRequired,
  validateStringLength,
  validateNumberRange,
  validatePositiveInteger,
  validateAndLog,
} from '@/utils/validation';

// Create module logger
const log = createLogger('API');

// ============================================
// ERROR HANDLING UTILITIES
// ============================================

/**
 * Check if an error is a network-related error
 * Handles Supabase AuthRetryableFetchError and other network errors
 */
function isNetworkError(error: any): boolean {
  if (!error) return false;
  
  // Check for Supabase AuthRetryableFetchError by name or constructor
  const errorName = error?.name || error?.constructor?.name || '';
  if (errorName === 'AuthRetryableFetchError' || 
      errorName.includes('RetryableFetch') ||
      errorName.includes('FetchError')) {
    return true;
  }
  
  // Check error message for network-related keywords
  const errorMessage = String(error?.message || error?.toString() || error || '').toLowerCase();
  const networkKeywords = [
    'network request failed',
    'network error',
    'fetch',
    'network',
    'econnrefused',
    'etimedout',
    'enotfound',
    'failed to fetch',
    'networkerror',
    'connection',
    'timeout',
    'offline',
  ];
  
  return networkKeywords.some(keyword => errorMessage.includes(keyword));
}

/**
 * Convert any error to a user-friendly error message
 */
function getUserFriendlyError(error: any): Error {
  // Always check for network errors first
  if (isNetworkError(error)) {
    return new Error('Network error: Please check your internet connection and try again.');
  }
  
  // Extract message from various error formats
  let message = 'An unexpected error occurred';
  
  if (error instanceof Error) {
    message = error.message || message;
    // Double-check the message itself for network errors
    if (isNetworkError({ message, name: error.name, constructor: error.constructor })) {
      return new Error('Network error: Please check your internet connection and try again.');
    }
  } else if (error?.message) {
    message = error.message;
  } else if (typeof error === 'string') {
    message = error;
  } else if (error) {
    message = String(error);
  }
  
  // Final check: if message contains network keywords, convert it
  if (isNetworkError({ message })) {
    return new Error('Network error: Please check your internet connection and try again.');
  }
  
  return new Error(message);
}

// ============================================
// AUTHENTICATION
// ============================================

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  profile_picture?: string;
  car_make?: string;
  car_model?: string;
  car_modifications?: string;
  has_active_subscription: boolean;
  subscription_expires_at?: string;
  current_status?: 'drifting' | 'event_selection';
  current_event_id?: string;
}

/**
 * Sign up a new user
 */
export async function signUp(email: string, password: string, username: string) {
  log.info('Sign up attempt', { email, username });
  
  // Validation
  const emailValidation = validateEmail(email);
  if (!validateAndLog(emailValidation, 'signUp email')) {
    throw new Error(emailValidation.error);
  }

  const passwordValidation = validatePassword(password);
  if (!validateAndLog(passwordValidation, 'signUp password')) {
    throw new Error(passwordValidation.error);
  }

  const usernameValidation = validateUsername(username);
  if (!validateAndLog(usernameValidation, 'signUp username')) {
    throw new Error(usernameValidation.error);
  }

  try {
    // 1. Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (authError) {
      log.error('Sign up auth error', authError);
      throw getUserFriendlyError(authError);
    }
  
  if (!authData.user) {
    console.error('No user returned from signup');
    throw new Error('Failed to create user');
  }

    log.info('Auth user created', { userId: authData.user.id });
    log.debug('Creating profile', { 
      id: authData.user.id, 
      username, 
      email 
    });

  // 2. Create profile
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      username,
      email,
      has_active_subscription: false,
    })
    .select()
    .maybeSingle(); // Use maybeSingle() instead of single() to handle empty results

    if (profileError) {
      // Check if it's an RLS error (before network check)
      if (profileError.code === '42501' || profileError.message?.includes('row-level security')) {
        throw new Error('RLS Policy Error: The INSERT policy may not be set correctly. Please check Supabase SQL Editor.');
      }
      
      // Log detailed error info for debugging
      log.error('Profile creation error', profileError, { code: profileError.code, message: profileError.message });
      
      throw getUserFriendlyError(profileError);
    }
  
  log.info('Profile insert completed', { hasData: !!profileData });

  if (!profileData) {
    // If profile wasn't returned, try to fetch it
    log.warn('Profile insert succeeded but no data returned, fetching profile...');
    const { data: fetchedProfile, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .maybeSingle();
    
      if (fetchError) {
        throw getUserFriendlyError(fetchError);
      }
      
      if (!fetchedProfile) {
        throw new Error('Profile was created but could not be retrieved');
      }
      
      log.info('Profile fetched successfully', { userId: fetchedProfile.id });
      return { user: authData.user, profile: fetchedProfile };
    }

    log.info('Profile created successfully', { userId: profileData.id, username: profileData.username });
    return { user: authData.user, profile: profileData };
  } catch (error: any) {
    log.error('Sign up failed', error);
    throw getUserFriendlyError(error);
  }
}

/**
 * Sign in existing user
 */
export async function signIn(email: string, password: string) {
  log.info('Sign in attempt', { email });
  
  // Validation
  const emailValidation = validateEmail(email);
  if (!validateAndLog(emailValidation, 'signIn email')) {
    throw new Error(emailValidation.error);
  }

  const passwordValidation = validateRequired(password, 'Password');
  if (!validateAndLog(passwordValidation, 'signIn password')) {
    throw new Error(passwordValidation.error);
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      log.error('Sign in error', error);
      throw getUserFriendlyError(error);
    }
    
    if (!data.user) {
      throw new Error('Login failed');
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      throw getUserFriendlyError(profileError);
    }
  
    // If profile doesn't exist, create it automatically
    if (!profile) {
      log.warn('Profile not found, creating one automatically', { userId: data.user.id });
      const { data: newProfile, error: createError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          username: data.user.email?.split('@')[0] || 'user',
          email: data.user.email || '',
          has_active_subscription: false,
        })
        .select()
        .maybeSingle();
    
      if (createError) {
        throw getUserFriendlyError(createError);
      }
      
      if (!newProfile) {
        throw new Error('Failed to create profile. Please try signing up again.');
      }
      
      log.info('Profile created automatically', { userId: newProfile.id });
      return { user: data.user, profile: newProfile };
    }

    log.info('Sign in successful', { userId: profile.id, username: profile.username });
    return { user: data.user, profile };
  } catch (error: any) {
    log.error('Sign in failed', error);
    throw getUserFriendlyError(error);
  }
}

/**
 * Sign out current user
 */
export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Sign out error:', error);
      throw new Error(`Failed to sign out: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Sign out failed:', error);
    throw error instanceof Error ? error : new Error('Failed to sign out');
  }
}

/**
 * Get current user profile
 */
export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      if (isNetworkError(authError)) {
        console.warn('⚠️ Network error getting user:', authError.message);
        throw new Error('NETWORK_ERROR');
      }
      console.error('Auth error getting user:', authError);
      return null;
    }
    
    if (!user) return null;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      if (isNetworkError(error)) {
        console.warn('⚠️ Network error fetching profile:', error.message);
        throw new Error('NETWORK_ERROR');
      }
      console.error('Error fetching profile:', error);
      return null;
    }

    return profile;
  } catch (error: any) {
    // Re-throw network errors so they can be handled upstream
    if (error?.message === 'NETWORK_ERROR' || isNetworkError(error)) {
      throw error;
    }
    // Other errors, return null
    console.error('Unexpected error in getCurrentUserProfile:', error);
    return null;
  }
}

/**
 * Update user profile
 */
export async function updateProfile(updates: Partial<UserProfile>) {
  log.info('Updating profile', { updates: Object.keys(updates) });
  
  // Validation
  if (!updates || typeof updates !== 'object') {
    throw new Error('Invalid profile updates: updates must be an object');
  }

  // Validate username if provided
  if (updates.username !== undefined) {
    const usernameValidation = validateUsername(updates.username);
    if (!validateAndLog(usernameValidation, 'updateProfile username')) {
      throw new Error(usernameValidation.error);
    }
    updates.username = updates.username.trim();
  }

  // Validate email if provided
  if (updates.email !== undefined) {
    const emailValidation = validateEmail(updates.email);
    if (!validateAndLog(emailValidation, 'updateProfile email')) {
      throw new Error(emailValidation.error);
    }
    updates.email = updates.email.trim();
  }

  // Validate car make if provided
  if (updates.car_make !== undefined && updates.car_make !== null) {
    const makeValidation = validateCarMakeModel(updates.car_make, 'Car make');
    if (!validateAndLog(makeValidation, 'updateProfile car_make')) {
      throw new Error(makeValidation.error);
    }
    updates.car_make = updates.car_make.trim();
  }

  // Validate car model if provided
  if (updates.car_model !== undefined && updates.car_model !== null) {
    const modelValidation = validateCarMakeModel(updates.car_model, 'Car model');
    if (!validateAndLog(modelValidation, 'updateProfile car_model')) {
      throw new Error(modelValidation.error);
    }
    updates.car_model = updates.car_model.trim();
  }

  // Validate car modifications if provided
  if (updates.car_modifications !== undefined && updates.car_modifications !== null) {
    const modsValidation = validateStringLength(updates.car_modifications, 0, 500, 'Car modifications');
    if (!validateAndLog(modsValidation, 'updateProfile car_modifications')) {
      throw new Error(modsValidation.error);
    }
    updates.car_modifications = updates.car_modifications.trim();
  }

  // Validate status if provided
  if (updates.current_status !== undefined) {
    const statusValidation = validateStatus(updates.current_status);
    if (!validateAndLog(statusValidation, 'updateProfile current_status')) {
      throw new Error(statusValidation.error);
    }
  }

  // Validate profile picture if provided
  if (updates.profile_picture !== undefined && updates.profile_picture !== null) {
    const imageValidation = validateImageUri(updates.profile_picture);
    if (!validateAndLog(imageValidation, 'updateProfile profile_picture')) {
      throw new Error(imageValidation.error);
    }
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when updating profile', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      log.error('Not authenticated when updating profile');
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .maybeSingle(); // Use maybeSingle() to handle edge cases

    if (error) {
      log.error('Profile update error', error);
      throw getUserFriendlyError(error);
    }
    
    if (!data) {
      const error = new Error('Profile not found');
      log.error('Profile not found after update', error);
      throw error;
    }
    
    log.info('Profile updated successfully', { userId: data.id });
    return data;
  } catch (error: any) {
    log.error('Update profile failed', error);
    throw error instanceof Error ? error : getUserFriendlyError(error);
  }
}

/**
 * Reset password
 */
export async function resetPassword(email: string) {
  // Validation
  const emailValidation = validateEmail(email);
  if (!validateAndLog(emailValidation, 'resetPassword email')) {
    throw new Error(emailValidation.error);
  }

  try {
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'ghostline://reset-password',
    });
    
    if (error) {
      console.error('Password reset error:', error);
      throw new Error(`Failed to send password reset email: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Password reset failed:', error);
    throw error instanceof Error ? error : new Error('Failed to reset password');
  }
}

// ============================================
// RUNS
// ============================================

/**
 * Save run to Supabase
 */
export async function saveRunToCloud(runResult: RunResult): Promise<void> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when saving run:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    if (!runResult || !runResult.id) {
      throw new Error('Invalid run data');
    }

    const { error } = await supabase.from('runs').insert({
      user_id: user.id,
      mode: runResult.mode,
      timestamp: new Date(runResult.startTime * 1000).toISOString(),
      duration: runResult.duration,
      location_lat: runResult.location?.latitude,
      location_lon: runResult.location?.longitude,
      solo_score: runResult.soloScore || null,
      online_score: runResult.onlineScore || null,
      telemetry_samples: runResult.samples || [],
      metadata: {},
    });

    if (error) {
      console.error('Failed to save run to cloud:', error);
      throw new Error(`Failed to save run: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Save run to cloud failed:', error);
    throw error instanceof Error ? error : new Error('Failed to save run to cloud');
  }
}

/**
 * Get user's runs from Supabase
 */
export async function getUserRuns(limit = 100): Promise<StoredRun[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('runs')
    .select('*')
    .eq('user_id', user.id)
    .order('timestamp', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching runs:', error);
    return [];
  }

  // Convert to StoredRun format
  return (data || []).map((run) => ({
    id: run.id,
    mode: run.mode as any,
    timestamp: new Date(run.timestamp).getTime(),
    date: run.timestamp,
    location: run.location_lat && run.location_lon
      ? { latitude: run.location_lat, longitude: run.location_lon }
      : undefined,
    duration: run.duration,
    soloScore: run.solo_score,
    onlineScore: run.online_score,
    samples: run.telemetry_samples || [],
    metadata: run.metadata || {},
  }));
}

/**
 * Delete run from Supabase
 */
export async function deleteRunFromCloud(runId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(runId, 'Run ID');
  if (!validateAndLog(uuidValidation, 'deleteRunFromCloud runId')) {
    throw new Error(uuidValidation.error);
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when deleting run:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { error } = await supabase
      .from('runs')
      .delete()
      .eq('id', runId)
      .eq('user_id', user.id); // Ensure user can only delete their own runs

    if (error) {
      console.error('Failed to delete run from cloud:', error);
      throw new Error(`Failed to delete run: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Delete run from cloud failed:', error);
    throw error instanceof Error ? error : new Error('Failed to delete run');
  }
}

// ============================================
// LEADERBOARDS
// ============================================

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  run_id: string;
  details?: string;
  user_id?: string;
  profile_picture?: string;
  total_wins?: number;
  win_rate?: number;
  team_members?: number; // For team tandem
}

/**
 * Get global leaderboard
 */
export async function getGlobalLeaderboard(limit = 100, friendsOnly = false): Promise<LeaderboardEntry[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    let query = supabase
      .from('leaderboards')
      .select(`
        *,
        profiles!leaderboards_user_id_fkey(id, username, profile_picture)
      `)
      .eq('leaderboard_type', 'global')
      .order('score', { ascending: false })
      .limit(limit);

    // Filter to friends only if requested
    if (friendsOnly && user) {
      const { data: friends } = await supabase
        .from('friends')
        .select('friend_id')
        .eq('user_id', user.id)
        .eq('status', 'accepted');
      
      const friendIds = friends?.map(f => f.friend_id) || [];
      friendIds.push(user.id); // Include self
      query = query.in('user_id', friendIds);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching leaderboard:', error);
      return [];
    }

    return (data || []).map((entry, index) => ({
      rank: index + 1,
      username: (entry.profiles as any)?.username || 'Unknown',
      score: entry.score,
      run_id: entry.run_id,
      user_id: (entry.profiles as any)?.id,
      profile_picture: (entry.profiles as any)?.profile_picture,
    }));
  } catch (error) {
    console.error('Failed to get global leaderboard:', error);
    return [];
  }
}

/**
 * Get battle leaderboard (by wins and win rate)
 */
export async function getBattleLeaderboard(limit = 100, friendsOnly = false): Promise<LeaderboardEntry[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Get all battle runs and calculate wins
    let runsQuery = supabase
      .from('runs')
      .select('user_id, metadata')
      .eq('mode', 'battle');

    if (friendsOnly && user) {
      const { data: friends } = await supabase
        .from('friends')
        .select('friend_id')
        .eq('user_id', user.id)
        .eq('status', 'accepted');
      
      const friendIds = friends?.map(f => f.friend_id) || [];
      friendIds.push(user.id);
      runsQuery = runsQuery.in('user_id', friendIds);
    }

    const { data: runs, error: runsError } = await runsQuery;

    if (runsError) {
      console.error('Error fetching battle runs:', runsError);
      return [];
    }

    // Calculate wins and total battles per user
    const userStats = new Map<string, { wins: number; total: number }>();
    runs?.forEach(run => {
      const userId = run.user_id;
      const current = userStats.get(userId) || { wins: 0, total: 0 };
      current.total++;
      if (run.metadata?.battleResult === 'win' || run.metadata?.battleResult?.won) {
        current.wins++;
      }
      userStats.set(userId, current);
    });

    // Get user profiles
    const userIds = Array.from(userStats.keys());
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, profile_picture')
      .in('id', userIds);

    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    // Create leaderboard entries sorted by wins
    const entries: LeaderboardEntry[] = Array.from(userStats.entries())
      .map(([userId, stats]) => {
        const profile = profileMap.get(userId);
        const winRate = stats.total > 0 ? (stats.wins / stats.total) * 100 : 0;
        return {
          rank: 0, // Will be set after sorting
          username: profile?.username || 'Unknown',
          score: stats.wins,
          run_id: '',
          user_id: userId,
          profile_picture: profile?.profile_picture,
          total_wins: stats.wins,
          win_rate: winRate,
          details: `${winRate.toFixed(0)}% win rate`,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    return entries;
  } catch (error) {
    console.error('Failed to get battle leaderboard:', error);
    return [];
  }
}

/**
 * Get tandem leaderboard (by tandem wins)
 */
export async function getTandemLeaderboard(limit = 100, friendsOnly = false): Promise<LeaderboardEntry[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Get all tandem runs
    let runsQuery = supabase
      .from('runs')
      .select('user_id, metadata')
      .eq('mode', 'tandem');

    if (friendsOnly && user) {
      const { data: friends } = await supabase
        .from('friends')
        .select('friend_id')
        .eq('user_id', user.id)
        .eq('status', 'accepted');
      
      const friendIds = friends?.map(f => f.friend_id) || [];
      friendIds.push(user.id);
      runsQuery = runsQuery.in('user_id', friendIds);
    }

    const { data: runs, error: runsError } = await runsQuery;

    if (runsError) {
      console.error('Error fetching tandem runs:', runsError);
      return [];
    }

    // Calculate tandem wins and total battles per user
    const userStats = new Map<string, { wins: number; total: number }>();
    runs?.forEach(run => {
      const userId = run.user_id;
      const current = userStats.get(userId) || { wins: 0, total: 0 };
      current.total++;
      if (run.metadata?.tandemResult === 'win' || run.metadata?.tandemResult?.won) {
        current.wins++;
      }
      userStats.set(userId, current);
    });

    // Get user profiles
    const userIds = Array.from(userStats.keys());
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, profile_picture')
      .in('id', userIds);

    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    // Create leaderboard entries
    const entries: LeaderboardEntry[] = Array.from(userStats.entries())
      .map(([userId, stats]) => {
        const profile = profileMap.get(userId);
        const winRate = stats.total > 0 ? (stats.wins / stats.total) * 100 : 0;
        return {
          rank: 0,
          username: profile?.username || 'Unknown',
          score: stats.wins,
          run_id: '',
          user_id: userId,
          profile_picture: profile?.profile_picture,
          total_wins: stats.wins,
          win_rate: winRate,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    return entries;
  } catch (error) {
    console.error('Failed to get tandem leaderboard:', error);
    return [];
  }
}

/**
 * Get team tandem leaderboard (by team score)
 */
export async function getTeamTandemLeaderboard(limit = 100, friendsOnly = false): Promise<LeaderboardEntry[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Get all team tandem runs
    let runsQuery = supabase
      .from('runs')
      .select('user_id, online_score, metadata')
      .eq('mode', 'team_tandem');

    if (friendsOnly && user) {
      const { data: friends } = await supabase
        .from('friends')
        .select('friend_id')
        .eq('user_id', user.id)
        .eq('status', 'accepted');
      
      const friendIds = friends?.map(f => f.friend_id) || [];
      friendIds.push(user.id);
      runsQuery = runsQuery.in('user_id', friendIds);
    }

    const { data: runs, error: runsError } = await runsQuery;

    if (runsError) {
      console.error('Error fetching team tandem runs:', runsError);
      return [];
    }

    // Group by team (assuming metadata.teamId or similar)
    const teamScores = new Map<string, { score: number; members: Set<string> }>();
    runs?.forEach(run => {
      const teamId = run.metadata?.teamId || run.metadata?.team_id || 'unknown';
      const current = teamScores.get(teamId) || { score: 0, members: new Set() };
      current.score = Math.max(current.score, run.online_score?.overall || 0);
      current.members.add(run.user_id);
      teamScores.set(teamId, current);
    });

    // Get team names (for now, use first member's username)
    const allUserIds = Array.from(new Set(Array.from(teamScores.values()).flatMap(t => Array.from(t.members))));
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, profile_picture')
      .in('id', allUserIds);

    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    // Create leaderboard entries
    const entries: LeaderboardEntry[] = Array.from(teamScores.entries())
      .map(([teamId, team]) => {
        const memberIds = Array.from(team.members);
        const memberProfiles = memberIds.map(id => profileMap.get(id)).filter(Boolean);
        
        // Use team name from metadata, or construct from member names
        const teamName = runs?.find(r => 
          (r.metadata?.teamId === teamId || r.metadata?.team_id === teamId) && 
          r.metadata?.teamName
        )?.metadata?.teamName || 
        (memberProfiles.length > 0 
          ? `${memberProfiles[0]?.username}'s Team`
          : 'Team');
        
        return {
          rank: 0,
          username: teamName, // Use team name instead of individual username
          score: team.score,
          run_id: '',
          user_id: memberIds[0] || '', // Keep first member ID for reference
          profile_picture: memberProfiles[0]?.profile_picture,
          team_members: team.members.size,
          details: teamName, // Store team name in details as well
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    return entries;
  } catch (error) {
    console.error('Failed to get team tandem leaderboard:', error);
    return [];
  }
}

/**
 * Get user's rank in a leaderboard
 */
export async function getUserLeaderboardRank(leaderboardType: 'global' | 'battle' | 'tandem' | 'team_tandem'): Promise<number | null> {
  // Validation
  const typeValidation = validateLeaderboardType(leaderboardType);
  if (!validateAndLog(typeValidation, 'getUserLeaderboardRank leaderboardType')) {
    return null;
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    // Get all entries for this leaderboard type, ordered by score
    const { data, error } = await supabase
      .from('leaderboards')
      .select('user_id, score')
      .eq('leaderboard_type', leaderboardType)
      .order('score', { ascending: false });

    if (error) {
      console.error('Error fetching leaderboard for rank:', error);
      return null;
    }

    if (!data || data.length === 0) return null;

    // Find user's position
    const userIndex = data.findIndex(entry => entry.user_id === user.id);
    if (userIndex === -1) return null;

    return userIndex + 1; // Rank is 1-based
  } catch (error) {
    console.error('Failed to get user leaderboard rank:', error);
    return null;
  }
}

/**
 * Submit score to leaderboard
 */
export async function submitToLeaderboard(
  runId: string,
  leaderboardType: 'global' | 'friends' | 'battle' | 'tandem',
  score: number,
  trackId?: string
): Promise<void> {
  // Validation
  const runIdValidation = validateUUID(runId, 'Run ID');
  if (!validateAndLog(runIdValidation, 'submitToLeaderboard runId')) {
    throw new Error(runIdValidation.error);
  }

  const typeValidation = validateLeaderboardType(leaderboardType);
  if (!validateAndLog(typeValidation, 'submitToLeaderboard leaderboardType')) {
    throw new Error(typeValidation.error);
  }

  const scoreValidation = validateScore(score, 'Score');
  if (!validateAndLog(scoreValidation, 'submitToLeaderboard score')) {
    throw new Error(scoreValidation.error);
  }

  if (trackId !== undefined && trackId !== null) {
    const trackIdValidation = validateUUID(trackId, 'Track ID');
    if (!validateAndLog(trackIdValidation, 'submitToLeaderboard trackId')) {
      throw new Error(trackIdValidation.error);
    }
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when submitting to leaderboard:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Calculate period start (for 30-day resets)
    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - (periodStart.getDate() % 30));

    const { error } = await supabase.from('leaderboards').insert({
      user_id: user.id,
      run_id: runId,
      leaderboard_type: leaderboardType,
      score,
      track_id: trackId || null,
      period_start: periodStart.toISOString(),
    });

    if (error) {
      console.error('Failed to submit to leaderboard:', error);
      throw new Error(`Failed to submit score: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Submit to leaderboard failed:', error);
    throw error instanceof Error ? error : new Error('Failed to submit to leaderboard');
  }
}

// ============================================
// FRIENDS
// ============================================

/**
 * User profile interface
 */
export interface UserProfile {
  id: string;
  username: string;
  profile_picture?: string;
  car_make?: string;
  car_model?: string;
  car_modifications?: string;
  current_status?: 'drifting' | 'event_selection' | undefined;
  current_event_id?: string;
}

/**
 * Get user's friends
 */
export async function getFriends(): Promise<UserProfile[]> {
  log.info('Fetching friends');
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      log.warn('No authenticated user, returning empty friends list');
      return [];
    }

    const { data, error } = await supabase
      .from('friends')
      .select(`
        friend_id,
        profiles!friends_friend_id_fkey(*)
      `)
      .eq('user_id', user.id)
      .eq('status', 'accepted');

    if (error) {
      log.error('Error fetching friends', error);
      return [];
    }

    const friends = (data || []).map((item) => (item.profiles as any));
    log.info('Friends fetched successfully', { count: friends.length });
    return friends;
  } catch (error: any) {
    log.error('Get friends failed', error);
    return [];
  }
}

/**
 * Send friend request
 */
export async function sendFriendRequest(friendUsername: string): Promise<void> {
  log.info('Sending friend request', { friendUsername });
  
  // Validation
  const usernameValidation = validateUsername(friendUsername);
  if (!validateAndLog(usernameValidation, 'sendFriendRequest username')) {
    throw new Error(usernameValidation.error);
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when sending friend request:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    if (friendUsername === user.email?.split('@')[0]) {
      throw new Error('You cannot add yourself as a friend');
    }

    // Find friend by username
    const { data: friend, error: friendError } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', friendUsername.trim())
      .maybeSingle();

    if (friendError) {
      console.error('Error finding friend:', friendError);
      throw new Error(`Failed to find user: ${friendError.message}`);
    }
    
    if (!friend) {
      throw new Error('User not found');
    }

    const { error } = await supabase.from('friends').insert({
      user_id: user.id,
      friend_id: friend.id,
      status: 'pending',
    });

    if (error) {
      log.error('Failed to send friend request', error);
      if (error.code === '23505') { // Unique constraint violation
        throw new Error('Friend request already sent or already friends');
      }
      throw new Error(`Failed to send friend request: ${error.message}`);
    }
    
    log.info('Friend request sent successfully', { friendUsername });
  } catch (error: any) {
    log.error('Send friend request failed', error);
    throw error instanceof Error ? error : new Error('Failed to send friend request');
  }
}

/**
 * Get pending friend requests (received)
 */
export async function getPendingFriendRequests(): Promise<any[]> {
  log.info('Fetching pending friend requests');
  
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when getting pending requests', authError);
      return [];
    }
    
    if (!user) {
      log.warn('No authenticated user, returning empty requests list');
      return [];
    }

    const { data, error } = await supabase
      .from('friends')
      .select(`
        id,
        user_id,
        profiles!friends_user_id_fkey(username, car_make, car_model, profile_picture)
      `)
      .eq('friend_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      log.error('Error fetching pending friend requests', error);
      return [];
    }

    const requests = (data || []).map((item) => ({
      id: item.id,
      username: (item.profiles as any)?.username || 'Unknown',
      car_make: (item.profiles as any)?.car_make,
      car_model: (item.profiles as any)?.car_model,
      profile_picture: (item.profiles as any)?.profile_picture,
    }));
    
    log.info('Pending friend requests fetched successfully', { count: requests.length });
    return requests;
  } catch (error: any) {
    log.error('Get pending friend requests failed', error);
    return [];
  }
}

/**
 * Get sent friend requests
 */
export async function getSentFriendRequests(): Promise<any[]> {
  log.info('Fetching sent friend requests');
  
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when getting sent requests', authError);
      return [];
    }
    
    if (!user) {
      log.warn('No authenticated user, returning empty sent requests list');
      return [];
    }

    const { data, error } = await supabase
      .from('friends')
      .select(`
        id,
        friend_id,
        profiles!friends_friend_id_fkey(username, car_make, car_model, profile_picture)
      `)
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      log.error('Error fetching sent friend requests', error);
      return [];
    }

    const requests = (data || []).map((item) => ({
      id: item.id,
      username: (item.profiles as any)?.username || 'Unknown',
      car_make: (item.profiles as any)?.car_make,
      car_model: (item.profiles as any)?.car_model,
      profile_picture: (item.profiles as any)?.profile_picture,
    }));
    
    log.info('Sent friend requests fetched successfully', { count: requests.length });
    return requests;
  } catch (error: any) {
    log.error('Get sent friend requests failed', error);
    return [];
  }
}

/**
 * Accept friend request
 */
export async function acceptFriendRequest(requestId: string): Promise<void> {
  log.info('Accepting friend request', { requestId });
  
  // Validation
  const uuidValidation = validateUUID(requestId, 'Request ID');
  if (!validateAndLog(uuidValidation, 'acceptFriendRequest requestId')) {
    throw new Error(uuidValidation.error);
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when accepting friend request:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { error, data } = await supabase
      .from('friends')
      .update({ status: 'accepted' })
      .eq('id', requestId)
      .eq('friend_id', user.id)
      .select();

    if (error) {
      log.error('Failed to accept friend request', error);
      throw new Error(`Failed to accept friend request: ${error.message}`);
    }
    
    if (!data || data.length === 0) {
      log.warn('Friend request not found or already processed', { requestId });
      throw new Error('Friend request not found or already processed');
    }
    
    log.info('Friend request accepted successfully', { requestId });
  } catch (error: any) {
    log.error('Accept friend request failed', error);
    throw error instanceof Error ? error : new Error('Failed to accept friend request');
  }
}

/**
 * Remove a friend
 */
export async function removeFriend(friendId: string): Promise<void> {
  log.info('Removing friend', { friendId });
  
  // Validation
  const uuidValidation = validateUUID(friendId, 'Friend ID');
  if (!validateAndLog(uuidValidation, 'removeFriend friendId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when removing friend', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Delete both friendship records (bidirectional)
    const { error: error1 } = await supabase
      .from('friends')
      .delete()
      .eq('user_id', user.id)
      .eq('friend_id', friendId);

    const { error: error2 } = await supabase
      .from('friends')
      .delete()
      .eq('user_id', friendId)
      .eq('friend_id', user.id);

    if (error1 || error2) {
      const error = error1 || error2;
      const errorMessage = error instanceof Error ? error.message : (typeof error === 'object' && error !== null && 'message' in error ? String((error as any).message) : 'Failed to remove friend');
      const errorObj = error instanceof Error ? error : new Error(errorMessage);
      log.error('Failed to remove friend', errorObj);
      throw errorObj;
    }
    
    log.info('Friend removed successfully', { friendId });
  } catch (error: any) {
    log.error('Remove friend failed', error);
    throw error instanceof Error ? error : new Error('Failed to remove friend');
  }
}

/**
 * Reject a friend request
 */
export async function rejectFriendRequest(requestId: string): Promise<void> {
  log.info('Rejecting friend request', { requestId });
  
  // Validation
  const uuidValidation = validateUUID(requestId, 'Request ID');
  if (!validateAndLog(uuidValidation, 'rejectFriendRequest requestId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when rejecting friend request', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Delete the friend request
    const { error, data } = await supabase
      .from('friends')
      .delete()
      .eq('id', requestId)
      .eq('friend_id', user.id)
      .eq('status', 'pending')
      .select();

    if (error) {
      log.error('Failed to reject friend request', error);
      throw new Error(`Failed to reject friend request: ${error.message}`);
    }
    
    if (!data || data.length === 0) {
      log.warn('Friend request not found or already processed', { requestId });
      throw new Error('Friend request not found or already processed');
    }
    
    log.info('Friend request rejected successfully', { requestId });
  } catch (error: any) {
    log.error('Reject friend request failed', error);
    throw error instanceof Error ? error : new Error('Failed to reject friend request');
  }
}

/**
 * Search for drivers by username
 */
export async function searchDrivers(query: string, limit = 20): Promise<UserProfile[]> {
  log.info('Searching drivers', { query, limit });
  
  // Validation
  const queryValidation = validateRequired(query, 'Search query');
  if (!validateAndLog(queryValidation, 'searchDrivers query')) {
    throw new Error(queryValidation.error);
  }

  const queryLengthValidation = validateStringLength(query.trim(), 1, 50, 'Search query');
  if (!validateAndLog(queryLengthValidation, 'searchDrivers query length')) {
    throw new Error(queryLengthValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when searching drivers', authError);
      return [];
    }
    
    if (!user) {
      return [];
    }

    // Search profiles by username (case-insensitive, partial match)
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, email, profile_picture, car_make, car_model, car_modifications, current_status, current_event_id, has_active_subscription')
      .ilike('username', `%${query.trim()}%`)
      .neq('id', user.id) // Exclude current user
      .limit(limit);

    if (error) {
      log.error('Error searching drivers', error);
      return [];
    }

    const results: UserProfile[] = (data || []).map((profile) => ({
      id: profile.id,
      username: profile.username,
      email: profile.email || '',
      profile_picture: profile.profile_picture,
      car_make: profile.car_make,
      car_model: profile.car_model,
      car_modifications: profile.car_modifications,
      current_status: profile.current_status as 'drifting' | 'event_selection' | undefined,
      current_event_id: profile.current_event_id,
      has_active_subscription: profile.has_active_subscription || false,
    }));

    log.info('Driver search completed', { query, resultCount: results.length });
    return results;
  } catch (error: any) {
    log.error('Search drivers failed', error);
    return [];
  }
}

// ============================================
// BATTLES
// ============================================

/**
 * Create a battle challenge
 */
export async function createBattle(opponentUsername: string, trackId?: string, type?: 'one_and_done' | 'best_of_3'): Promise<string> {
  // Validation
  const usernameValidation = validateUsername(opponentUsername);
  if (!validateAndLog(usernameValidation, 'createBattle opponentUsername')) {
    throw new Error(usernameValidation.error);
  }

  if (trackId !== undefined && trackId !== null) {
    const trackIdValidation = validateUUID(trackId, 'Track ID');
    if (!validateAndLog(trackIdValidation, 'createBattle trackId')) {
      throw new Error(trackIdValidation.error);
    }
  }

  if (type !== undefined) {
    const typeValidation = validateBattleType(type);
    if (!validateAndLog(typeValidation, 'createBattle type')) {
      throw new Error(typeValidation.error);
    }
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when creating battle:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Find opponent
    const { data: opponent, error: opponentError } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', opponentUsername.trim())
      .maybeSingle();

    if (opponentError) {
      console.error('Error finding opponent:', opponentError);
      throw new Error(`Failed to find opponent: ${opponentError.message}`);
    }
    
    if (!opponent) {
      throw new Error('Opponent not found');
    }

    if (opponent.id === user.id) {
      throw new Error('You cannot challenge yourself');
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hour timeout

    const { data, error } = await supabase
      .from('battles')
      .insert({
        challenger_id: user.id,
        opponent_id: opponent.id,
        status: 'pending',
        track_id: trackId || null,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Failed to create battle:', error);
      throw new Error(`Failed to create battle: ${error.message}`);
    }
    
    if (!data || !data.id) {
      throw new Error('Battle was created but ID was not returned');
    }
    
    return data.id;
  } catch (error: any) {
    console.error('Create battle failed:', error);
    throw error instanceof Error ? error : new Error('Failed to create battle');
  }
}

/**
 * Get user's battles
 */
export async function getBattles(): Promise<any[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('battles')
    .select(`
      *,
      challenger:profiles!battles_challenger_id_fkey(username),
      opponent:profiles!battles_opponent_id_fkey(username)
    `)
    .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching battles:', error);
    return [];
  }

  return data || [];
}

/**
 * Get a single battle by ID
 */
export async function getBattle(battleId: string): Promise<any | null> {
  // Validation
  const uuidValidation = validateUUID(battleId, 'Battle ID');
  if (!validateAndLog(uuidValidation, 'getBattle battleId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('battles')
      .select(`
        *,
        challenger:profiles!battles_challenger_id_fkey(username),
        opponent:profiles!battles_opponent_id_fkey(username)
      `)
      .eq('id', battleId)
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .maybeSingle();

    if (error) {
      log.error('Error fetching battle', error);
      return null;
    }

    return data;
  } catch (error: any) {
    log.error('Get battle failed', error);
    return null;
  }
}

/**
 * Accept a battle challenge
 */
export async function acceptBattle(battleId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(battleId, 'Battle ID');
  if (!validateAndLog(uuidValidation, 'acceptBattle battleId')) {
    throw new Error(uuidValidation.error);
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when accepting battle:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Check if battle exists and user is the opponent
    const { data: battle, error: checkError } = await supabase
      .from('battles')
      .select('*')
      .eq('id', battleId)
      .eq('opponent_id', user.id)
      .eq('status', 'pending')
      .maybeSingle();

    if (checkError) {
      console.error('Error checking battle:', checkError);
      throw new Error(`Failed to check battle: ${checkError.message}`);
    }

    if (!battle) {
      throw new Error('Battle not found or already processed');
    }

    // Check if battle has expired
    const expiresAt = new Date(battle.expires_at);
    if (expiresAt < new Date()) {
      // Update status to expired
      await supabase
        .from('battles')
        .update({ status: 'expired' })
        .eq('id', battleId);
      throw new Error('This battle challenge has expired');
    }

    // Update battle status to accepted
    const { error } = await supabase
      .from('battles')
      .update({ status: 'accepted' })
      .eq('id', battleId)
      .eq('opponent_id', user.id);

    if (error) {
      console.error('Failed to accept battle:', error);
      throw new Error(`Failed to accept battle: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Accept battle failed:', error);
    throw error instanceof Error ? error : new Error('Failed to accept battle');
  }
}

/**
 * Deny a battle challenge
 */
export async function denyBattle(battleId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(battleId, 'Battle ID');
  if (!validateAndLog(uuidValidation, 'denyBattle battleId')) {
    throw new Error(uuidValidation.error);
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when denying battle:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Update battle status to denied (or delete it)
    const { error } = await supabase
      .from('battles')
      .update({ status: 'denied' })
      .eq('id', battleId)
      .eq('opponent_id', user.id);

    if (error) {
      console.error('Failed to deny battle:', error);
      throw new Error(`Failed to deny battle: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Deny battle failed:', error);
    throw error instanceof Error ? error : new Error('Failed to deny battle');
  }
}

/**
 * Get pending tandem challenge count for notifications
 */
export async function getPendingTandemCount(): Promise<number> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return 0;

    const { data, error } = await supabase
      .from('battles')
      .select('id', { count: 'exact' })
      .eq('opponent_id', user.id)
      .eq('status', 'pending')
      .eq('metadata->>mode', 'tandem')
      .gt('expires_at', new Date().toISOString()); // Not expired

    if (error) {
      log.error('Error fetching pending tandem count', error instanceof Error ? error : new Error(String(error)));
      return 0;
    }

    return data?.length || 0;
  } catch (error: unknown) {
    log.error('Get pending tandem count failed', error instanceof Error ? error : new Error(String(error)));
    return 0;
  }
}

/**
 * Get user's tandem win rate
 */
export async function getUserTandemWinRate(userId: string): Promise<number> {
  try {
    const { data, error } = await supabase
      .from('battles')
      .select('winner_id, status')
      .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
      .eq('status', 'completed')
      .eq('metadata->>mode', 'tandem');

    if (error) {
      log.error('Error fetching tandem stats', error);
      return 0;
    }

    if (!data || data.length === 0) return 0;

    const wins = data.filter(b => b.winner_id === userId).length;
    return Math.round((wins / data.length) * 100);
  } catch (error: unknown) {
    log.error('Get tandem win rate failed', error instanceof Error ? error : new Error(String(error)));
    return 0;
  }
}

/**
 * Get pending battle count for notifications
 */
export async function getPendingBattleCount(): Promise<number> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return 0;

    const { data, error } = await supabase
      .from('battles')
      .select('id', { count: 'exact' })
      .eq('opponent_id', user.id)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString()); // Not expired

    if (error) {
      console.error('Error fetching pending battle count:', error);
      return 0;
    }

    return data?.length || 0;
  } catch (error) {
    console.error('Get pending battle count failed:', error);
    return 0;
  }
}

/**
 * Get user's win rate for battles
 */
export async function getUserBattleWinRate(userId: string): Promise<number> {
  try {
    const { data, error } = await supabase
      .from('battles')
      .select('winner_id, status')
      .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
      .eq('status', 'completed');

    if (error) {
      console.error('Error fetching battle stats:', error);
      return 0;
    }

    if (!data || data.length === 0) return 0;

    const wins = data.filter(b => b.winner_id === userId).length;
    return Math.round((wins / data.length) * 100);
  } catch (error) {
    console.error('Get battle win rate failed:', error);
    return 0;
  }
}

/**
 * Get completed battles that need to show results (not yet viewed)
 */
export async function getUnviewedBattleResults(): Promise<any[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('battles')
      .select(`
        *,
        challenger:profiles!battles_challenger_id_fkey(username),
        opponent:profiles!battles_opponent_id_fkey(username)
      `)
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .eq('status', 'completed')
      .is('results_viewed', null) // Not yet viewed
      .order('created_at', { ascending: false })
      .limit(1); // Only show most recent

    if (error) {
      console.error('Error fetching unviewed battle results:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Get unviewed battle results failed:', error);
    return [];
  }
}

/**
 * Mark battle results as viewed
 */
export async function markBattleResultsViewed(battleId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(battleId, 'Battle ID');
  if (!validateAndLog(uuidValidation, 'markBattleResultsViewed battleId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { error } = await supabase
      .from('battles')
      .update({ results_viewed: new Date().toISOString() })
      .eq('id', battleId);

    if (error) {
      console.error('Error marking battle results as viewed:', error);
      throw new Error(`Failed to mark results as viewed: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Mark battle results viewed failed:', error);
    throw error instanceof Error ? error : new Error('Failed to mark results as viewed');
  }
}

/**
 * Submit a run for a battle and update battle status
 * This links the run to the battle and auto-completes if both runs are submitted
 */
export async function submitBattleRun(battleId: string, runId: string, score: number): Promise<void> {
  // Validation
  const battleIdValidation = validateUUID(battleId, 'Battle ID');
  if (!validateAndLog(battleIdValidation, 'submitBattleRun battleId')) {
    throw new Error(battleIdValidation.error);
  }

  const runIdValidation = validateUUID(runId, 'Run ID');
  if (!validateAndLog(runIdValidation, 'submitBattleRun runId')) {
    throw new Error(runIdValidation.error);
  }

  const scoreValidation = validateScore(score, 'Score');
  if (!validateAndLog(scoreValidation, 'submitBattleRun score')) {
    throw new Error(scoreValidation.error);
  }

  try {

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when submitting battle run:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Get battle to check user's role
    const { data: battle, error: battleError } = await supabase
      .from('battles')
      .select('*')
      .eq('id', battleId)
      .maybeSingle();

    if (battleError) {
      throw new Error(`Failed to get battle: ${battleError.message}`);
    }

    if (!battle) {
      throw new Error('Battle not found');
    }

    // Check if user is part of this battle
    if (battle.challenger_id !== user.id && battle.opponent_id !== user.id) {
      throw new Error('You are not part of this battle');
    }

    // Check if battle is accepted
    if (battle.status !== 'accepted') {
      throw new Error('Battle must be accepted before submitting runs');
    }

    // Determine which run field to update
    const isChallenger = battle.challenger_id === user.id;
    const updateField = isChallenger ? 'challenger_run_id' : 'opponent_run_id';

    // Update battle with run ID
    const { data: updatedBattle, error: updateError } = await supabase
      .from('battles')
      .update({ [updateField]: runId })
      .eq('id', battleId)
      .select()
      .maybeSingle();

    if (updateError) {
      console.error('Failed to update battle with run:', updateError);
      throw new Error(`Failed to submit battle run: ${updateError.message}`);
    }

    // Check if both runs are now submitted
    if (updatedBattle?.challenger_run_id && updatedBattle?.opponent_run_id) {
      // Get both runs to compare scores
      const { data: challengerRun, error: challengerError } = await supabase
        .from('runs')
        .select('solo_score, online_score')
        .eq('id', updatedBattle.challenger_run_id)
        .maybeSingle();

      const { data: opponentRun, error: opponentError } = await supabase
        .from('runs')
        .select('solo_score, online_score')
        .eq('id', updatedBattle.opponent_run_id)
        .maybeSingle();

      if (challengerError || opponentError) {
        console.error('Error fetching runs for comparison:', challengerError || opponentError);
        // Continue without auto-completion - can be done manually later
        return;
      }

      // Determine winner based on scores
      const challengerScore = challengerRun?.solo_score?.totalScore || challengerRun?.online_score?.overall || 0;
      const opponentScore = opponentRun?.solo_score?.totalScore || opponentRun?.online_score?.overall || 0;

      let winnerId: string | null = null;
      if (challengerScore > opponentScore) {
        winnerId = battle.challenger_id;
      } else if (opponentScore > challengerScore) {
        winnerId = battle.opponent_id;
      }
      // If scores are equal, winner_id remains null (tie)

      // Complete the battle
      const { error: completeError } = await supabase
        .from('battles')
        .update({
          status: 'completed',
          winner_id: winnerId,
        })
        .eq('id', battleId);

      if (completeError) {
        console.error('Failed to complete battle:', completeError);
        // Don't throw - battle was updated with run, completion can be retried
      }
    }
  } catch (error: any) {
    console.error('Submit battle run failed:', error);
    throw error instanceof Error ? error : new Error('Failed to submit battle run');
  }
}

/**
 * Update user status (drifting, event selection, etc.)
 */
export async function updateUserStatus(status: 'drifting' | 'event_selection', eventId?: string): Promise<void> {
  // Validation
  const statusValidation = validateStatus(status);
  if (!validateAndLog(statusValidation, 'updateUserStatus status')) {
    throw new Error(statusValidation.error);
  }

  if (eventId !== undefined && eventId !== null && eventId.trim().length > 0) {
    const eventIdValidation = validateStringLength(eventId.trim(), 1, 100, 'Event ID');
    if (!validateAndLog(eventIdValidation, 'updateUserStatus eventId')) {
      throw new Error(eventIdValidation.error);
    }
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when updating status:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        current_status: status,
        current_event_id: eventId || null,
      })
      .eq('id', user.id);

    if (error) {
      console.error('Failed to update user status:', error);
      throw new Error(`Failed to update status: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Update user status failed:', error);
    throw error instanceof Error ? error : new Error('Failed to update user status');
  }
}


/**
 * Get users by status (for finding drivers at events)
 */
export async function getUsersByStatus(status: 'drifting' | 'event_selection', eventId?: string): Promise<UserProfile[]> {
  // Validation
  const statusValidation = validateStatus(status);
  if (!statusValidation.isValid) {
    log.warn('Invalid status in getUsersByStatus', { status, error: statusValidation.error });
    return [];
  }

  if (eventId !== undefined && eventId !== null && eventId.trim().length > 0) {
    const eventIdValidation = validateStringLength(eventId.trim(), 1, 100, 'Event ID');
    if (!eventIdValidation.isValid) {
      log.warn('Invalid eventId in getUsersByStatus', { eventId, error: eventIdValidation.error });
      return [];
    }
  }

  try {
    let query = supabase
      .from('profiles')
      .select('*')
      .eq('current_status', status);

    if (eventId) {
      query = query.eq('current_event_id', eventId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching users by status:', error);
      return [];
    }

    return (data || []) as UserProfile[];
  } catch (error) {
    console.error('Get users by status failed:', error);
    return [];
  }
}

/**
 * Save layout to cloud
 */
export async function saveLayoutToCloud(layout: {
  id: string;
  name: string;
  eventId?: string;
  eventName?: string;
  trackConfig: any;
}): Promise<void> {
  // Validation
  if (!layout || typeof layout !== 'object') {
    throw new Error('Layout object is required');
  }

  const layoutIdValidation = validateUUID(layout.id, 'Layout ID');
  if (!validateAndLog(layoutIdValidation, 'saveLayoutToCloud layout.id')) {
    throw new Error(layoutIdValidation.error);
  }

  const nameValidation = validateLayoutName(layout.name);
  if (!validateAndLog(nameValidation, 'saveLayoutToCloud layout.name')) {
    throw new Error(nameValidation.error);
  }

  if (layout.eventId !== undefined && layout.eventId !== null) {
    const eventIdValidation = validateStringLength(layout.eventId, 1, 100, 'Event ID');
    if (!validateAndLog(eventIdValidation, 'saveLayoutToCloud layout.eventId')) {
      throw new Error(eventIdValidation.error);
    }
  }

  if (layout.eventName !== undefined && layout.eventName !== null) {
    const eventNameValidation = validateStringLength(layout.eventName, 1, 200, 'Event Name');
    if (!validateAndLog(eventNameValidation, 'saveLayoutToCloud layout.eventName')) {
      throw new Error(eventNameValidation.error);
    }
  }

  if (!layout.trackConfig || typeof layout.trackConfig !== 'object') {
    throw new Error('Track config is required and must be an object');
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when saving layout:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { error } = await supabase
      .from('layouts')
      .upsert({
        id: layout.id,
        user_id: user.id,
        name: layout.name,
        event_id: layout.eventId || null,
        event_name: layout.eventName || null,
        track_config: layout.trackConfig,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'id',
      });

    if (error) {
      console.error('Failed to save layout to cloud:', error);
      throw new Error(`Failed to save layout: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Save layout to cloud failed:', error);
    throw error instanceof Error ? error : new Error('Failed to save layout to cloud');
  }
}

/**
 * Get layouts from cloud
 */
export async function getLayoutsFromCloud(eventId?: string): Promise<any[]> {
  try {
    let query = supabase
      .from('layouts')
      .select('*')
      .order('likes', { ascending: false })
      .order('created_at', { ascending: false });

    if (eventId) {
      query = query.eq('event_id', eventId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching layouts from cloud:', error);
      return [];
    }

    return (data || []).map((layout) => ({
      id: layout.id,
      name: layout.name,
      eventId: layout.event_id,
      eventName: layout.event_name,
      trackConfig: layout.track_config,
      createdAt: layout.created_at,
      updatedAt: layout.updated_at,
      likes: layout.likes || 0,
      createdBy: layout.user_id,
    }));
  } catch (error) {
    console.error('Get layouts from cloud failed:', error);
    return [];
  }
}

/**
 * Like a layout (increment likes count)
 */
export async function likeLayoutCloud(layoutId: string): Promise<void> {
  try {
    const { error } = await supabase.rpc('increment_layout_likes', {
      layout_id: layoutId,
    });

    // If RPC doesn't exist, use update instead
    if (error && error.message?.includes('function') && error.message?.includes('does not exist')) {
      const { data: layout, error: fetchError } = await supabase
        .from('layouts')
        .select('likes')
        .eq('id', layoutId)
        .maybeSingle();

      if (fetchError || !layout) {
        throw new Error('Layout not found');
      }

      const { error: updateError } = await supabase
        .from('layouts')
        .update({ likes: (layout.likes || 0) + 1 })
        .eq('id', layoutId);

      if (updateError) {
        throw updateError;
      }
    } else if (error) {
      throw error;
    }
  } catch (error: any) {
    console.error('Like layout failed:', error);
    throw error instanceof Error ? error : new Error('Failed to like layout');
  }
}

/**
 * Search layouts in cloud by name
 */
export async function searchLayoutsCloud(query: string, eventId?: string): Promise<any[]> {
  try {
    let dbQuery = supabase
      .from('layouts')
      .select('*')
      .ilike('name', `%${query}%`)
      .order('likes', { ascending: false })
      .order('created_at', { ascending: false });

    if (eventId) {
      dbQuery = dbQuery.eq('event_id', eventId);
    }

    const { data, error } = await dbQuery;

    if (error) {
      console.error('Error searching layouts in cloud:', error);
      return [];
    }

    return (data || []).map((layout) => ({
      id: layout.id,
      name: layout.name,
      eventId: layout.event_id,
      eventName: layout.event_name,
      trackConfig: layout.track_config,
      createdAt: layout.created_at,
      updatedAt: layout.updated_at,
      likes: layout.likes || 0,
      createdBy: layout.user_id,
    }));
  } catch (error) {
    console.error('Search layouts cloud failed:', error);
    return [];
  }
}

// ============================================
// TANDEM CHALLENGES (Individual Head-to-Head)
// ============================================

/**
 * Create a tandem challenge (head-to-head)
 */
export async function createTandemChallenge(opponentUsername: string, trackId?: string): Promise<string> {
  // Validation
  const usernameValidation = validateUsername(opponentUsername);
  if (!validateAndLog(usernameValidation, 'createTandemChallenge opponentUsername')) {
    throw new Error(usernameValidation.error);
  }

  if (trackId !== undefined && trackId !== null) {
    const trackIdValidation = validateUUID(trackId, 'Track ID');
    if (!validateAndLog(trackIdValidation, 'createTandemChallenge trackId')) {
      throw new Error(trackIdValidation.error);
    }
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when creating tandem challenge', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Find opponent
    const { data: opponent, error: opponentError } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', opponentUsername.trim())
      .maybeSingle();

    if (opponentError) {
      log.error('Error finding opponent', opponentError);
      throw new Error(`Failed to find opponent: ${opponentError.message}`);
    }
    
    if (!opponent) {
      throw new Error('Opponent not found');
    }

    if (opponent.id === user.id) {
      throw new Error('You cannot challenge yourself');
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hour timeout

    // Use battles table but with mode='tandem' in metadata
    const { data, error } = await supabase
      .from('battles')
      .insert({
        challenger_id: user.id,
        opponent_id: opponent.id,
        status: 'pending',
        track_id: trackId || null,
        expires_at: expiresAt.toISOString(),
        metadata: { mode: 'tandem' }, // Mark as tandem challenge
      })
      .select()
      .maybeSingle();

    if (error) {
      log.error('Failed to create tandem challenge', error);
      throw new Error(`Failed to create tandem challenge: ${error.message}`);
    }
    
    if (!data || !data.id) {
      throw new Error('Tandem challenge was created but ID was not returned');
    }
    
    log.info('Tandem challenge created', { challengeId: data.id, opponent: opponentUsername });
    return data.id;
  } catch (error: any) {
    log.error('Create tandem challenge failed', error);
    throw error instanceof Error ? error : new Error('Failed to create tandem challenge');
  }
}

/**
 * Get user's tandem challenges
 */
export async function getTandemChallenges(): Promise<any[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('battles')
      .select(`
        *,
        challenger:profiles!battles_challenger_id_fkey(username, profile_picture),
        opponent:profiles!battles_opponent_id_fkey(username, profile_picture)
      `)
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .eq('metadata->>mode', 'tandem') // Filter for tandem challenges
      .order('created_at', { ascending: false });

    if (error) {
      log.error('Error fetching tandem challenges', error);
      return [];
    }

    return data || [];
  } catch (error: any) {
    log.error('Get tandem challenges failed', error);
    return [];
  }
}

/**
 * Get a single tandem challenge by ID
 */
export async function getTandemChallenge(tandemId: string): Promise<any | null> {
  // Validation
  const uuidValidation = validateUUID(tandemId, 'Tandem ID');
  if (!validateAndLog(uuidValidation, 'getTandemChallenge tandemId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('battles')
      .select(`
        *,
        challenger:profiles!battles_challenger_id_fkey(username, profile_picture),
        opponent:profiles!battles_opponent_id_fkey(username, profile_picture)
      `)
      .eq('id', tandemId)
      .eq('metadata->>mode', 'tandem')
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .maybeSingle();

    if (error) {
      log.error('Error fetching tandem challenge', error);
      return null;
    }

    return data;
  } catch (error: any) {
    log.error('Get tandem challenge failed', error);
    return null;
  }
}

/**
 * Accept a tandem challenge
 */
export async function acceptTandemChallenge(tandemId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(tandemId, 'Tandem ID');
  if (!validateAndLog(uuidValidation, 'acceptTandemChallenge tandemId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when accepting tandem challenge', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Check if tandem challenge exists and user is the opponent
    const { data: tandem, error: checkError } = await supabase
      .from('battles')
      .select('*')
      .eq('id', tandemId)
      .eq('opponent_id', user.id)
      .eq('status', 'pending')
      .eq('metadata->>mode', 'tandem')
      .maybeSingle();

    if (checkError) {
      log.error('Error checking tandem challenge', checkError);
      throw new Error(`Failed to check tandem challenge: ${checkError.message}`);
    }

    if (!tandem) {
      throw new Error('Tandem challenge not found or already processed');
    }

    // Check if tandem challenge has expired
    const expiresAt = new Date(tandem.expires_at);
    if (expiresAt < new Date()) {
      // Update status to expired
      await supabase
        .from('battles')
        .update({ status: 'expired' })
        .eq('id', tandemId);
      throw new Error('This tandem challenge has expired');
    }

    // Update tandem challenge status to accepted
    const { error } = await supabase
      .from('battles')
      .update({ status: 'accepted' })
      .eq('id', tandemId)
      .eq('opponent_id', user.id);

    if (error) {
      log.error('Failed to accept tandem challenge', error);
      throw new Error(`Failed to accept tandem challenge: ${error.message}`);
    }

    log.info('Tandem challenge accepted', { tandemId });
  } catch (error: any) {
    log.error('Accept tandem challenge failed', error);
    throw error instanceof Error ? error : new Error('Failed to accept tandem challenge');
  }
}

/**
 * Deny a tandem challenge
 */
export async function denyTandemChallenge(tandemId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(tandemId, 'Tandem ID');
  if (!validateAndLog(uuidValidation, 'denyTandemChallenge tandemId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when denying tandem challenge', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Update tandem challenge status to denied
    const { error } = await supabase
      .from('battles')
      .update({ status: 'denied' })
      .eq('id', tandemId)
      .eq('opponent_id', user.id)
      .eq('metadata->>mode', 'tandem');

    if (error) {
      log.error('Failed to deny tandem challenge', error);
      throw new Error(`Failed to deny tandem challenge: ${error.message}`);
    }

    log.info('Tandem challenge denied', { tandemId });
  } catch (error: any) {
    log.error('Deny tandem challenge failed', error);
    throw error instanceof Error ? error : new Error('Failed to deny tandem challenge');
  }
}

/**
 * Submit a tandem run (similar to submitBattleRun)
 */
export async function submitTandemRun(tandemId: string, runId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(tandemId, 'Tandem ID');
  if (!validateAndLog(uuidValidation, 'submitTandemRun tandemId')) {
    throw new Error(uuidValidation.error);
  }

  const runIdValidation = validateUUID(runId, 'Run ID');
  if (!validateAndLog(runIdValidation, 'submitTandemRun runId')) {
    throw new Error(runIdValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when submitting tandem run', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Get tandem challenge
    const { data: tandem, error: tandemError } = await supabase
      .from('battles')
      .select('*')
      .eq('id', tandemId)
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .eq('metadata->>mode', 'tandem')
      .maybeSingle();

    if (tandemError || !tandem) {
      throw new Error('Tandem challenge not found');
    }

    if (tandem.status !== 'accepted') {
      throw new Error('Tandem challenge must be accepted before submitting runs');
    }

    // Get run to verify it belongs to user and is a tandem run
    const { data: run, error: runError } = await supabase
      .from('runs')
      .select('*')
      .eq('id', runId)
      .eq('user_id', user.id)
      .eq('mode', 'tandem')
      .maybeSingle();

    if (runError || !run) {
      throw new Error('Run not found or invalid');
    }

    // Update tandem challenge with run ID
    const isChallenger = tandem.challenger_id === user.id;
    const updateData: any = {};
    
    if (isChallenger) {
      updateData.challenger_run_id = runId;
    } else {
      updateData.opponent_run_id = runId;
    }

    // Check if both runs are submitted
    const challengerRunId = isChallenger ? runId : tandem.challenger_run_id;
    const opponentRunId = isChallenger ? tandem.opponent_run_id : runId;

    if (challengerRunId && opponentRunId) {
      // Both runs submitted, determine winner
      const challengerRun = challengerRunId === runId ? run : await getRunById(challengerRunId);
      const opponentRun = opponentRunId === runId ? run : await getRunById(opponentRunId);

      if (challengerRun && opponentRun) {
        const challengerScore = challengerRun.online_score?.overall || 0;
        const opponentScore = opponentRun.online_score?.overall || 0;
        
        updateData.winner_id = challengerScore > opponentScore 
          ? tandem.challenger_id 
          : challengerScore < opponentScore 
          ? tandem.opponent_id 
          : null; // Tie
        updateData.status = 'completed';
      }
    }

    const { error: updateError } = await supabase
      .from('battles')
      .update(updateData)
      .eq('id', tandemId);

    if (updateError) {
      log.error('Failed to submit tandem run', updateError);
      throw new Error(`Failed to submit tandem run: ${updateError.message}`);
    }

    // Submit to tandem leaderboard
    if (run.online_score?.overall) {
      await submitToLeaderboard(runId, 'tandem', run.online_score.overall);
    }

    // Update run metadata with opponent info and result
    if (challengerRunId && opponentRunId) {
      const opponentId = isChallenger ? tandem.opponent_id : tandem.challenger_id;
      const result = tandem.winner_id === user.id ? 'win' : tandem.winner_id ? 'loss' : 'tie';
      
      // Get opponent username
      const { data: opponentProfile } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', opponentId)
        .maybeSingle();

      // Update both runs' metadata
      const metadataUpdate = {
        tandemOpponent: opponentProfile?.username || 'Unknown',
        tandemResult: result,
        tandemId: tandemId,
      };

      // Update challenger run
      if (challengerRunId) {
        const challengerRunData = challengerRunId === runId ? run : await getRunById(challengerRunId);
        if (challengerRunData?.metadata) {
          await supabase
            .from('runs')
            .update({
              metadata: {
                ...challengerRunData.metadata,
                ...metadataUpdate,
              }
            })
            .eq('id', challengerRunId);
        }
      }

      // Update opponent run
      if (opponentRunId) {
        const opponentRunData = opponentRunId === runId ? run : await getRunById(opponentRunId);
        if (opponentRunData?.metadata) {
          await supabase
            .from('runs')
            .update({
              metadata: {
                ...opponentRunData.metadata,
                ...metadataUpdate,
              }
            })
            .eq('id', opponentRunId);
        }
      }
    }

    log.info('Tandem run submitted', { tandemId, runId, isChallenger });
  } catch (error: any) {
    log.error('Submit tandem run failed', error);
    throw error instanceof Error ? error : new Error('Failed to submit tandem run');
  }
}

/**
 * Get completed tandem challenges that need to show results (not yet viewed)
 */
export async function getUnviewedTandemResults(): Promise<any[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('battles')
      .select(`
        *,
        challenger:profiles!battles_challenger_id_fkey(username),
        opponent:profiles!battles_opponent_id_fkey(username)
      `)
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .eq('status', 'completed')
      .eq('metadata->>mode', 'tandem') // Filter for tandem challenges
      .is('results_viewed', null) // Not yet viewed
      .order('created_at', { ascending: false })
      .limit(1); // Only show most recent

    if (error) {
      log.error('Error fetching unviewed tandem results', error);
      return [];
    }

    return data || [];
  } catch (error: unknown) {
    log.error('Get unviewed tandem results failed', error instanceof Error ? error : new Error(String(error)));
    return [];
  }
}

/**
 * Mark tandem results as viewed
 */
export async function markTandemResultsViewed(tandemId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(tandemId, 'Tandem ID');
  if (!validateAndLog(uuidValidation, 'markTandemResultsViewed tandemId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { error } = await supabase
      .from('battles')
      .update({ results_viewed: new Date().toISOString() })
      .eq('id', tandemId)
      .eq('metadata->>mode', 'tandem'); // Ensure it's a tandem challenge

    if (error) {
      log.error('Error marking tandem results as viewed', error);
      throw new Error(`Failed to mark results as viewed: ${error.message}`);
    }
  } catch (error: any) {
    log.error('Mark tandem results viewed failed', error);
    throw error instanceof Error ? error : new Error('Failed to mark results as viewed');
  }
}

/**
 * Get a run by ID (from cloud)
 */
export async function getRunById(runId: string): Promise<any | null> {
  // Validation
  const uuidValidation = validateUUID(runId, 'Run ID');
  if (!validateAndLog(uuidValidation, 'getRunById runId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('runs')
      .select('*')
      .eq('id', runId)
      .maybeSingle();

    if (error) {
      log.error('Error fetching run', error);
      return null;
    }

    return data;
  } catch (error: any) {
    log.error('Get run by ID failed', error);
    return null;
  }
}

// ============================================
// TEAM TANDEM
// ============================================

export interface TeamSession {
  id: string;
  team_lead_id: string;
  team_name: string;
  track_id?: string;
  status: 'lobby' | 'ready' | 'running' | 'processing' | 'results';
  team_score?: number;
  team_size: number;
  created_at: string;
}

export interface TeamMember {
  id: string;
  user_id: string;
  session_id: string;
  run_id?: string;
  is_ready: boolean;
  joined_at: string;
  user?: {
    username: string;
    profile_picture?: string;
  };
}

/**
 * Create a team tandem session
 */
export async function createTeamSession(teamName: string, trackId?: string): Promise<string> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when creating team session:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('team_sessions')
      .insert({
        team_lead_id: user.id,
        team_name: teamName,
        track_id: trackId || null,
        status: 'lobby',
        team_size: 1, // Start with just the lead
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Failed to create team session:', error);
      throw new Error(`Failed to create team session: ${error.message}`);
    }
    
    if (!data || !data.id) {
      throw new Error('Team session was created but ID was not returned');
    }
    
    // Add team lead as first member
    await supabase
      .from('team_session_members')
      .insert({
        session_id: data.id,
        user_id: user.id,
        is_ready: false,
      });
    
    return data.id;
  } catch (error: any) {
    console.error('Create team session failed:', error);
    throw error instanceof Error ? error : new Error('Failed to create team session');
  }
}

/**
 * Join a team tandem session
 */
export async function joinTeamSession(sessionId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(sessionId, 'Session ID');
  if (!validateAndLog(uuidValidation, 'joinTeamSession sessionId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when joining team session:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Check session exists and has space
    const { data: session, error: sessionError } = await supabase
      .from('team_sessions')
      .select('team_size, status')
      .eq('id', sessionId)
      .maybeSingle();

    if (sessionError || !session) {
      throw new Error('Team session not found');
    }

    if (session.status !== 'lobby') {
      throw new Error('Team session is not accepting new members');
    }

    // Check current member count
    const { count, error: countError } = await supabase
      .from('team_session_members')
      .select('*', { count: 'exact' })
      .eq('session_id', sessionId);

    if (countError) {
      throw new Error(`Failed to check team size: ${countError.message}`);
    }

    if ((count || 0) >= 6) {
      throw new Error('Team session is full (maximum 6 members)');
    }

    // Add member
    const { error: insertError } = await supabase
      .from('team_session_members')
      .insert({
        session_id: sessionId,
        user_id: user.id,
        is_ready: false,
      });

    if (insertError) {
      if (insertError.code === '23505') { // Unique constraint violation
        throw new Error('You are already a member of this team session');
      }
      throw new Error(`Failed to join team session: ${insertError.message}`);
    }

    // Update team size
    await supabase
      .from('team_sessions')
      .update({ team_size: (count || 0) + 1 })
      .eq('id', sessionId);
  } catch (error: any) {
    console.error('Join team session failed:', error);
    throw error instanceof Error ? error : new Error('Failed to join team session');
  }
}

/**
 * Get user's team sessions
 */
export async function getUserTeamSessions(): Promise<TeamSession[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    // Get sessions where user is a member
    const { data: memberSessions, error: memberError } = await supabase
      .from('team_session_members')
      .select('session_id')
      .eq('user_id', user.id);

    if (memberError || !memberSessions) {
      return [];
    }

    const sessionIds = memberSessions.map(m => m.session_id);

    // Get sessions where user is team lead
    const { data: leadSessions, error: leadError } = await supabase
      .from('team_sessions')
      .select('*')
      .eq('team_lead_id', user.id)
      .in('status', ['lobby', 'ready', 'running']);

    // Get sessions where user is a member
    const { data: memberSessionsData, error: memberSessionsError } = await supabase
      .from('team_sessions')
      .select('*')
      .in('id', sessionIds)
      .in('status', ['lobby', 'ready', 'running']);

    const allSessions = [
      ...(leadSessions || []),
      ...(memberSessionsData || []),
    ];

    // Remove duplicates
    const uniqueSessions = Array.from(
      new Map(allSessions.map(s => [s.id, s])).values()
    );

    return uniqueSessions;
  } catch (error: any) {
    log.error('Get user team sessions failed', error);
    return [];
  }
}

/**
 * Submit a run for a team session
 */
export async function submitTeamRun(sessionId: string, runId: string): Promise<void> {
  // Validation
  const sessionIdValidation = validateUUID(sessionId, 'Session ID');
  if (!validateAndLog(sessionIdValidation, 'submitTeamRun sessionId')) {
    throw new Error(sessionIdValidation.error);
  }

  const runIdValidation = validateUUID(runId, 'Run ID');
  if (!validateAndLog(runIdValidation, 'submitTeamRun runId')) {
    throw new Error(runIdValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when submitting team run:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Update member's run_id and mark as ready
    const { error } = await supabase
      .from('team_session_members')
      .update({ run_id: runId, is_ready: true })
      .eq('session_id', sessionId)
      .eq('user_id', user.id);

    if (error) {
      log.error('Failed to submit team run', error);
      throw new Error(`Failed to submit team run: ${error.message}`);
    }

    // Update session status to running if not already
    const { data: session } = await supabase
      .from('team_sessions')
      .select('status')
      .eq('id', sessionId)
      .maybeSingle();

    if (session && session.status === 'ready') {
      await supabase
        .from('team_sessions')
        .update({ status: 'running' })
        .eq('id', sessionId);
    }

    // Update run metadata with team info
    const { data: runData } = await supabase
      .from('runs')
      .select('metadata')
      .eq('id', runId)
      .maybeSingle();

    if (runData) {
      const { data: sessionData } = await supabase
        .from('team_sessions')
        .select('team_name')
        .eq('id', sessionId)
        .maybeSingle();

      await supabase
        .from('runs')
        .update({
          metadata: {
            ...runData.metadata,
            teamTandem: true,
            teamSessionId: sessionId,
            teamName: sessionData?.team_name || 'Team',
          }
        })
        .eq('id', runId);
    }

    log.info('Team run submitted', { sessionId, runId });
  } catch (error: any) {
    console.error('Submit team run failed:', error);
    throw error instanceof Error ? error : new Error('Failed to submit team run');
  }
}

/**
 * Get a team session by ID
 */
export async function getTeamSession(sessionId: string): Promise<TeamSession | null> {
  // Validation
  const uuidValidation = validateUUID(sessionId, 'Session ID');
  if (!validateAndLog(uuidValidation, 'getTeamSession sessionId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('team_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (error) {
      log.error('Error fetching team session', error);
      return null;
    }

    return data;
  } catch (error: any) {
    log.error('Get team session failed', error);
    return null;
  }
}

/**
 * Get team session members
 */
export async function getTeamSessionMembers(sessionId: string): Promise<TeamMember[]> {
  // Validation
  const uuidValidation = validateUUID(sessionId, 'Session ID');
  if (!validateAndLog(uuidValidation, 'getTeamSessionMembers sessionId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('team_session_members')
      .select(`
        *,
        user:profiles!team_session_members_user_id_fkey(username, profile_picture)
      `)
      .eq('session_id', sessionId)
      .order('joined_at', { ascending: true });

    if (error) {
      log.error('Error fetching team members', error);
      return [];
    }

    return (data || []).map((member: any) => ({
      id: member.id,
      user_id: member.user_id,
      session_id: member.session_id,
      run_id: member.run_id,
      is_ready: member.is_ready,
      joined_at: member.joined_at,
      user: member.user,
    }));
  } catch (error: any) {
    log.error('Get team session members failed', error);
    return [];
  }
}

/**
 * Leave a team session
 */
export async function leaveTeamSession(sessionId: string): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(sessionId, 'Session ID');
  if (!validateAndLog(uuidValidation, 'leaveTeamSession sessionId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when leaving team session', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Remove member from session
    const { error } = await supabase
      .from('team_session_members')
      .delete()
      .eq('session_id', sessionId)
      .eq('user_id', user.id);

    if (error) {
      log.error('Failed to leave team session', error);
      throw new Error(`Failed to leave team session: ${error.message}`);
    }

    // Update team size
    const { count } = await supabase
      .from('team_session_members')
      .select('*', { count: 'exact' })
      .eq('session_id', sessionId);

    await supabase
      .from('team_sessions')
      .update({ team_size: count || 0 })
      .eq('id', sessionId);

    log.info('Left team session', { sessionId });
  } catch (error: any) {
    log.error('Leave team session failed', error);
    throw error instanceof Error ? error : new Error('Failed to leave team session');
  }
}

/**
 * Set team member ready status
 */
export async function setTeamMemberReady(sessionId: string, isReady: boolean): Promise<void> {
  // Validation
  const uuidValidation = validateUUID(sessionId, 'Session ID');
  if (!validateAndLog(uuidValidation, 'setTeamMemberReady sessionId')) {
    throw new Error(uuidValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when setting ready status', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Update ready status
    const { error } = await supabase
      .from('team_session_members')
      .update({ is_ready: isReady })
      .eq('session_id', sessionId)
      .eq('user_id', user.id);

    if (error) {
      log.error('Failed to set ready status', error);
      throw new Error(`Failed to set ready status: ${error.message}`);
    }

    // Check if all members are ready, update session status
    if (isReady) {
      const { data: members } = await supabase
        .from('team_session_members')
        .select('is_ready')
        .eq('session_id', sessionId);

      const allReady = members?.every(m => m.is_ready) && (members?.length || 0) >= 2;
      
      if (allReady) {
        await supabase
          .from('team_sessions')
          .update({ status: 'ready' })
          .eq('id', sessionId);
      }
    }

    log.info('Ready status updated', { sessionId, isReady });
  } catch (error: any) {
    log.error('Set team member ready failed', error);
    throw error instanceof Error ? error : new Error('Failed to set ready status');
  }
}

/**
 * Complete team session and calculate team score
 */
export async function completeTeamSession(sessionId: string): Promise<void> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.error('Auth error when completing team session:', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Get session and verify user is team lead
    const { data: session, error: sessionError } = await supabase
      .from('team_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (sessionError || !session) {
      throw new Error('Team session not found');
    }

    if (session.team_lead_id !== user.id) {
      throw new Error('Only the team lead can complete the session');
    }

    // Get all members with runs
    const { data: members, error: membersError } = await supabase
      .from('team_session_members')
      .select('run_id')
      .eq('session_id', sessionId)
      .not('run_id', 'is', null);

    if (membersError) {
      throw new Error(`Failed to get team members: ${membersError.message}`);
    }

    if (!members || members.length < 2) {
      throw new Error('At least 2 team members must submit runs');
    }

    // Get all runs and calculate total team score
    let totalScore = 0;
    for (const member of members) {
      if (member.run_id) {
        const { data: run, error: runError } = await supabase
          .from('runs')
          .select('online_score')
          .eq('id', member.run_id)
          .maybeSingle();

        if (!runError && run?.online_score?.overall) {
          totalScore += run.online_score.overall;
        }
      }
    }

    // Update session with team score and mark as completed
    const { error: updateError } = await supabase
      .from('team_sessions')
      .update({
        status: 'results',
        team_score: totalScore,
      })
      .eq('id', sessionId);

    if (updateError) {
      throw new Error(`Failed to complete team session: ${updateError.message}`);
    }
  } catch (error: any) {
    console.error('Complete team session failed:', error);
    throw error instanceof Error ? error : new Error('Failed to complete team session');
  }
}

// ============================================
// EVENTS & BOOKMARKS
// ============================================

/**
 * Get user's bookmarked events
 */
export async function getBookmarkedEvents(): Promise<any[]> {
  log.info('Getting bookmarked events');
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when getting bookmarked events', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Get user's bookmarked events from profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('bookmarked_events')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      log.error('Failed to get bookmarked events', profileError);
      throw new Error(`Failed to get bookmarked events: ${profileError.message}`);
    }

    // TODO: If bookmarked_events is stored as array of IDs, fetch event details
    // For now, return empty array if not implemented
    const eventIds = profile?.bookmarked_events || [];
    log.info('Bookmarked events retrieved', { count: eventIds.length });
    return eventIds;
  } catch (error: any) {
    log.error('Get bookmarked events failed', error);
    throw error instanceof Error ? error : new Error('Failed to get bookmarked events');
  }
}

/**
 * Bookmark an event
 */
export async function bookmarkEvent(eventId: string): Promise<void> {
  log.info('Bookmarking event', { eventId });
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when bookmarking event', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Get current bookmarks
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('bookmarked_events')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      log.error('Failed to get current bookmarks', profileError);
      throw new Error(`Failed to get bookmarks: ${profileError.message}`);
    }

    const currentBookmarks = (profile?.bookmarked_events as string[]) || [];
    if (currentBookmarks.includes(eventId)) {
      log.warn('Event already bookmarked', { eventId });
      return; // Already bookmarked
    }

    // Add event to bookmarks
    const updatedBookmarks = [...currentBookmarks, eventId];
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ bookmarked_events: updatedBookmarks })
      .eq('id', user.id);

    if (updateError) {
      log.error('Failed to bookmark event', updateError);
      throw new Error(`Failed to bookmark event: ${updateError.message}`);
    }

    log.info('Event bookmarked successfully', { eventId });
  } catch (error: any) {
    log.error('Bookmark event failed', error);
    throw error instanceof Error ? error : new Error('Failed to bookmark event');
  }
}

/**
 * Unbookmark an event
 */
export async function unbookmarkEvent(eventId: string): Promise<void> {
  log.info('Unbookmarking event', { eventId });
  
  // Validation
  const eventIdValidation = validateRequired(eventId, 'Event ID');
  if (!validateAndLog(eventIdValidation, 'unbookmarkEvent eventId')) {
    throw new Error(eventIdValidation.error);
  }

  const eventIdLengthValidation = validateStringLength(eventId, 1, 100, 'Event ID');
  if (!validateAndLog(eventIdLengthValidation, 'unbookmarkEvent eventId length')) {
    throw new Error(eventIdLengthValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when unbookmarking event', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Get current bookmarks
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('bookmarked_events')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      log.error('Failed to get current bookmarks', profileError);
      throw new Error(`Failed to get bookmarks: ${profileError.message}`);
    }

    const currentBookmarks = (profile?.bookmarked_events as string[]) || [];
    const updatedBookmarks = currentBookmarks.filter(id => id !== eventId);

    // Update bookmarks
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ bookmarked_events: updatedBookmarks })
      .eq('id', user.id);

    if (updateError) {
      log.error('Failed to unbookmark event', updateError);
      throw new Error(`Failed to unbookmark event: ${updateError.message}`);
    }

    log.info('Event unbookmarked successfully', { eventId });
  } catch (error: any) {
    log.error('Unbookmark event failed', error);
    throw error instanceof Error ? error : new Error('Failed to unbookmark event');
  }
}

// ============================================
// PROFILE PICTURE UPLOAD
// ============================================

/**
 * Upload profile picture to Supabase Storage
 */
export async function uploadProfilePicture(imageUri: string): Promise<string> {
  log.info('Uploading profile picture');
  
  // Validation
  const imageValidation = validateImageUri(imageUri);
  if (!validateAndLog(imageValidation, 'uploadProfilePicture imageUri')) {
    throw new Error(imageValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when uploading profile picture', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // TODO: Implement actual file upload to Supabase Storage
    // For now, return a placeholder URL
    log.warn('Profile picture upload not fully implemented', { imageUri });
    return imageUri; // Placeholder - should return storage URL
  } catch (error: any) {
    log.error('Upload profile picture failed', error);
    throw error instanceof Error ? error : new Error('Failed to upload profile picture');
  }
}

/**
 * Upload car build picture to Supabase Storage
 */
export async function uploadCarPicture(imageUri: string): Promise<string> {
  log.info('Uploading car picture');
  
  // Validation
  const imageValidation = validateImageUri(imageUri);
  if (!validateAndLog(imageValidation, 'uploadCarPicture imageUri')) {
    throw new Error(imageValidation.error);
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      log.error('Auth error when uploading car picture', authError);
      throw new Error('Authentication failed. Please log in again.');
    }
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    // TODO: Implement actual file upload to Supabase Storage
    // For now, return a placeholder URL
    log.warn('Car picture upload not fully implemented', { imageUri });
    return imageUri; // Placeholder - should return storage URL
  } catch (error: any) {
    log.error('Upload car picture failed', error);
    throw error instanceof Error ? error : new Error('Failed to upload car picture');
  }
}

