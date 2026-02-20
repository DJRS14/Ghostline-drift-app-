/**
 * Supabase Client Configuration
 * 
 * SETUP INSTRUCTIONS:
 * 1. Go to https://supabase.com and create a project
 * 2. Go to Settings → API
 * 3. Copy your "Project URL" and "anon public" key
 * 4. Replace the values below OR use environment variables
 */

import { createClient } from '@supabase/supabase-js';

// Supabase Configuration
// IMPORTANT: Never commit API keys to version control!
// Use environment variables or a secure secrets management system
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Validate that required environment variables are set
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing Supabase configuration. Please set the following environment variables:\n' +
    '  - EXPO_PUBLIC_SUPABASE_URL\n' +
    '  - EXPO_PUBLIC_SUPABASE_ANON_KEY\n\n' +
    'See .env.example for setup instructions.'
  );
}

// Create Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

// Database types (for TypeScript)
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          email: string;
          profile_picture: string | null;
          car_make: string | null;
          car_model: string | null;
          car_modifications: string | null;
          has_active_subscription: boolean;
          subscription_expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      runs: {
        Row: {
          id: string;
          user_id: string;
          mode: string;
          timestamp: string;
          duration: number;
          location_lat: number | null;
          location_lon: number | null;
          solo_score: any;
          online_score: any;
          telemetry_samples: any;
          metadata: any;
          created_at: string;
        };
      };
      leaderboards: {
        Row: {
          id: string;
          user_id: string;
          run_id: string;
          leaderboard_type: string;
          score: number;
          rank: number | null;
          track_id: string | null;
          period_start: string | null;
          created_at: string;
        };
      };
    };
  };
};

