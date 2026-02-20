/**
 * Run History Storage Service
 * Handles saving, loading, and managing drift run data
 * Syncs with Supabase when configured, falls back to local storage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { TelemetrySample } from '@/utils/telemetry';
import { RunResult } from '@/hooks/useTelemetryRecording';
import { saveRunToCloud, getUserRuns, deleteRunFromCloud } from './api';
import { createLogger } from '@/utils/logger';
import {
  validateUUID,
  validateScoringMode,
  validateNumberRange,
  validateScore,
} from '@/utils/validation';

const log = createLogger('RunStorage');

const STORAGE_KEY_RUNS = '@ghostline_runs';
const RUN_RETENTION_DAYS = 30;

// Check if Supabase is configured
// Since we have the URL hardcoded in utils/supabase.ts, we'll always use Supabase
const isSupabaseConfigured = () => {
  // Check if Supabase URL is set (either from env or hardcoded)
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://ughnnvfmunsusonselqe.supabase.co';
  return url && url !== 'YOUR_SUPABASE_URL_HERE' && url.startsWith('http');
};

export interface StoredRun {
  id: string;
  mode: 'solo' | 'online' | 'battle' | 'tandem';
  timestamp: number;
  date: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  duration: number;
  videoUri?: string; // URI of recorded video file (for camera overlay recordings)
  soloScore?: {
    totalScore: number;
    bestComboScore: number;
    longestDriftTime: number;
    maxSpeed: number;
    maxAngle: number;
    totalTransitions: number;
  };
  onlineScore?: {
    angleScore: number;
    lineScore: number;
    styleScore: number;
    overall: number;
  };
  samples: TelemetrySample[];
  metadata?: {
    trackId?: string;
    trackName?: string;
    battleOpponent?: string;
    teamMembers?: string[];
    battleResult?: 'win' | 'loss' | 'tie';
    tandemResult?: 'win' | 'loss' | 'tie';
    teamTandem?: boolean;
  };
}

/**
 * Save a run to storage (local + cloud if configured)
 */
export async function saveRun(runResult: RunResult): Promise<void> {
  log.info('Saving run', {
    id: runResult?.id,
    mode: runResult?.mode,
    samples: runResult?.samples?.length || 0,
    hasVideo: !!runResult?.videoUri,
  });

  // Validation
  if (!runResult || typeof runResult !== 'object') {
    log.error('Invalid run data: not an object');
    throw new Error('Invalid run data: run result must be an object');
  }

  if (!runResult.id) {
    log.error('Invalid run data: missing ID');
    throw new Error('Invalid run data: missing ID');
  }

  const runIdValidation = validateUUID(runResult.id, 'Run ID');
  if (!runIdValidation.isValid) {
    const error = new Error(runIdValidation.error || 'Invalid run ID');
    log.error('Invalid run ID', error);
    throw error;
  }

  const modeValidation = validateScoringMode(runResult.mode);
  if (!modeValidation.isValid) {
    const error = new Error(modeValidation.error || `Invalid run mode: ${runResult.mode}`);
    log.error('Invalid run mode', error);
    throw error;
  }

  if (typeof runResult.startTime !== 'number' || runResult.startTime <= 0) {
    const error = new Error(`Invalid start time: ${runResult.startTime}`);
    log.error('Invalid start time', error);
    throw error;
  }

  if (runResult.duration !== undefined) {
    const durationValidation = validateNumberRange(runResult.duration, 0, 3600, 'Duration');
    if (!durationValidation.isValid) {
      const error = new Error(durationValidation.error || 'Invalid duration');
      log.error('Invalid duration', error);
      throw error;
    }
  }

  if (runResult.soloScore?.totalScore !== undefined) {
    const scoreValidation = validateScore(runResult.soloScore.totalScore, 'Solo Score');
    if (!scoreValidation.isValid) {
      const error = new Error(scoreValidation.error || 'Invalid solo score');
      log.error('Invalid solo score', error);
      throw error;
    }
  }

  if (runResult.onlineScore?.overall !== undefined) {
    const scoreValidation = validateNumberRange(runResult.onlineScore.overall, 0, 100, 'Online Score');
    if (!scoreValidation.isValid) {
      const error = new Error(scoreValidation.error || 'Invalid online score');
      log.error('Invalid online score', error);
      throw error;
    }
  }

  if (!runResult.samples || runResult.samples.length === 0) {
    log.warn('Warning: Saving run with no samples');
  }

  try {

    const useSupabase = isSupabaseConfigured();
    
    // Always save locally first
    const storedRun: StoredRun = {
      id: runResult.id,
      mode: runResult.mode,
      timestamp: runResult.startTime * 1000,
      date: new Date(runResult.startTime * 1000).toISOString(),
      location: runResult.location,
      duration: runResult.duration || 0,
      soloScore: runResult.soloScore,
      onlineScore: runResult.onlineScore,
      samples: runResult.samples || [],
      videoUri: runResult.videoUri, // Save video URI if available
    };

    console.log('📦 Stored run prepared:', {
      id: storedRun.id,
      mode: storedRun.mode,
      timestamp: storedRun.timestamp,
      samples: storedRun.samples.length,
      videoUri: storedRun.videoUri || 'none',
    });

    // Save to local storage
    try {
      const existingRuns = await loadAllRunsLocal();
      console.log('📂 Existing runs in storage:', existingRuns.length);
      const updatedRuns = [storedRun, ...existingRuns];
      const trimmedRuns = updatedRuns.slice(0, 100);
      await AsyncStorage.setItem(STORAGE_KEY_RUNS, JSON.stringify(trimmedRuns));
      console.log('✅ Run saved to local storage. Total runs:', trimmedRuns.length);
    } catch (localError: any) {
      console.error('❌ Failed to save run locally:', localError);
      throw new Error(`Failed to save run locally: ${localError?.message || 'Unknown error'}`);
    }

    // Also save to Supabase if configured
    if (useSupabase) {
      try {
        await saveRunToCloud(runResult);
      } catch (cloudError: any) {
        console.error('Failed to save to cloud, but saved locally:', cloudError);
        // Continue - local save succeeded, cloud save is optional
        // Don't throw here, as local save is the primary storage
      }
    }
  } catch (error: any) {
    console.error('Failed to save run:', error);
    throw error instanceof Error ? error : new Error('Failed to save run');
  }
}

/**
 * Load all runs from storage (tries cloud first, falls back to local)
 */
export async function loadAllRuns(): Promise<StoredRun[]> {
  const useSupabase = isSupabaseConfigured();

  if (useSupabase) {
    try {
      const cloudRuns = await getUserRuns();
      if (cloudRuns.length > 0) {
        // Also sync to local storage
        await AsyncStorage.setItem(STORAGE_KEY_RUNS, JSON.stringify(cloudRuns));
        return cloudRuns;
      }
    } catch (error) {
      console.error('Failed to load from cloud, using local:', error);
    }
  }

  // Fallback to local storage
  return loadAllRunsLocal();
}

/**
 * Load runs from local storage only
 */
async function loadAllRunsLocal(): Promise<StoredRun[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY_RUNS);
    if (!data) return [];
    
    const runs: StoredRun[] = JSON.parse(data);
    
    // Filter out runs older than retention period
    const now = Date.now();
    const retentionMs = RUN_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const validRuns = runs.filter(run => (now - run.timestamp) < retentionMs);
    
    // If some runs were filtered, save the cleaned list
    if (validRuns.length !== runs.length) {
      await AsyncStorage.setItem(STORAGE_KEY_RUNS, JSON.stringify(validRuns));
    }
    
    // Sort by timestamp (newest first)
    return validRuns.sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    console.error('Failed to load runs:', error);
    return [];
  }
}

/**
 * Load a specific run by ID
 */
export async function loadRun(runId: string): Promise<StoredRun | null> {
  try {
    if (!runId || typeof runId !== 'string') {
      console.error('Invalid run ID provided:', runId);
      return null;
    }

    const runs = await loadAllRuns();
    const run = runs.find(run => run.id === runId);
    
    if (!run) {
      console.log(`Run with ID ${runId} not found`);
      return null;
    }
    
    return run;
  } catch (error: any) {
    console.error('Failed to load run:', error);
    return null;
  }
}

/**
 * Delete a run by ID (local + cloud if configured)
 */
export async function deleteRun(runId: string): Promise<boolean> {
  try {
    if (!runId || typeof runId !== 'string') {
      console.error('Invalid run ID provided:', runId);
      return false;
    }

    const useSupabase = isSupabaseConfigured();

    // Delete from local storage
    try {
      const runs = await loadAllRunsLocal();
      const runExists = runs.some(run => run.id === runId);
      
      if (!runExists) {
        console.log(`Run with ID ${runId} not found in local storage`);
        // Still try to delete from cloud if configured
      } else {
        const filteredRuns = runs.filter(run => run.id !== runId);
        await AsyncStorage.setItem(STORAGE_KEY_RUNS, JSON.stringify(filteredRuns));
      }
    } catch (localError: any) {
      console.error('Failed to delete run from local storage:', localError);
      // Continue to try cloud deletion
    }

    // Also delete from cloud if configured
    if (useSupabase) {
      try {
        await deleteRunFromCloud(runId);
      } catch (cloudError: any) {
        console.error('Failed to delete from cloud:', cloudError);
        // Continue - local delete may have succeeded
      }
    }

    return true;
  } catch (error: any) {
    console.error('Failed to delete run:', error);
    return false;
  }
}

/**
 * Delete all runs
 */
export async function deleteAllRuns(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_RUNS);
    // Note: Cloud deletion would need to be done separately
  } catch (error) {
    console.error('Failed to delete all runs:', error);
    throw error;
  }
}

/**
 * Get run statistics with extended metrics for rotating best score
 */
export async function getRunStats(): Promise<{
  totalRuns: number;
  totalDuration: number;
  bestSoloScore: number;
  bestOnlineScore: number;
  runsByMode: Record<string, number>;
  // Extended metrics for rotating best score
  battleWins: number;
  tandemWins: number;
  teamTandemScore: number;
  longestDriftSeconds: number;
  highestSpeed: number; // mph
  highestAngle: number; // degrees
}> {
  try {
    const runs = await loadAllRuns();
    
    // Calculate battle wins (runs with battle mode and winning metadata)
    const battleWins = runs.filter(run => 
      run.mode === 'battle' && 
      run.metadata?.battleResult === 'win'
    ).length;
    
    // Calculate tandem wins
    const tandemWins = runs.filter(run => 
      run.mode === 'tandem' && 
      run.metadata?.tandemResult === 'win'
    ).length;
    
    // Calculate highest team tandem score
    const teamTandemScore = Math.max(
      ...runs
        .filter(run => run.mode === 'tandem' && run.metadata?.teamTandem)
        .map(run => run.onlineScore?.overall || 0),
      0
    );
    
    // Calculate longest drift in seconds
    const longestDriftSeconds = Math.max(
      ...runs
        .filter(run => run.soloScore)
        .map(run => run.soloScore!.longestDriftTime || 0),
      0
    );
    
    // Calculate highest speed (convert m/s to mph)
    const highestSpeed = Math.max(
      ...runs
        .filter(run => run.soloScore)
        .map(run => {
          // Convert m/s to mph (soloScore.maxSpeed is in m/s)
          return (run.soloScore!.maxSpeed || 0) * 2.23694;
        }),
      0
    );
    
    // Calculate highest angle (convert radians to degrees)
    const highestAngle = Math.max(
      ...runs
        .filter(run => run.soloScore)
        .map(run => {
          // Convert radians to degrees
          return ((run.soloScore!.maxAngle || 0) * 180) / Math.PI;
        }),
      0
    );
    
    const stats = {
      totalRuns: runs.length,
      totalDuration: runs.reduce((sum, run) => sum + run.duration, 0),
      bestSoloScore: Math.max(
        ...runs
          .filter(run => run.soloScore)
          .map(run => run.soloScore!.totalScore),
        0
      ),
      bestOnlineScore: Math.max(
        ...runs
          .filter(run => run.onlineScore)
          .map(run => run.onlineScore!.overall),
        0
      ),
      runsByMode: runs.reduce((acc, run) => {
        acc[run.mode] = (acc[run.mode] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      battleWins,
      tandemWins,
      teamTandemScore,
      longestDriftSeconds,
      highestSpeed,
      highestAngle,
    };
    
    return stats;
  } catch (error) {
    console.error('Failed to get run stats:', error);
    return {
      totalRuns: 0,
      totalDuration: 0,
      bestSoloScore: 0,
      bestOnlineScore: 0,
      runsByMode: {},
      battleWins: 0,
      tandemWins: 0,
      teamTandemScore: 0,
      longestDriftSeconds: 0,
      highestSpeed: 0,
      highestAngle: 0,
    };
  }
}

/**
 * Clean up old runs (auto-delete after 30 days)
 */
export async function cleanupOldRuns(): Promise<number> {
  try {
    const runs = await loadAllRunsLocal();
    const now = Date.now();
    const retentionMs = RUN_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    
    const validRuns = runs.filter(run => (now - run.timestamp) < retentionMs);
    const deletedCount = runs.length - validRuns.length;
    
    if (deletedCount > 0) {
      await AsyncStorage.setItem(STORAGE_KEY_RUNS, JSON.stringify(validRuns));
    }
    
    return deletedCount;
  } catch (error) {
    console.error('Failed to cleanup old runs:', error);
    return 0;
  }
}
