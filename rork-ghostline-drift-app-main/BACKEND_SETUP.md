# GHOSTLINE Backend Setup Guide

This guide will help you set up a backend for the GHOSTLINE drift app. We recommend **Supabase** for the fastest setup, but we'll also cover other options.

## Option 1: Supabase (Recommended - Fastest Setup)

### Why Supabase?
- ✅ Free tier with generous limits
- ✅ Built-in authentication
- ✅ Real-time database (PostgreSQL)
- ✅ Easy React Native integration
- ✅ Automatic API generation
- ✅ Row-level security

### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up for a free account
3. Click "New Project"
4. Fill in:
   - **Name**: `ghostline-drift`
   - **Database Password**: (save this securely!)
   - **Region**: Choose closest to you
5. Wait ~2 minutes for project to initialize

### Step 2: Get API Keys

1. Go to **Settings** → **API**
2. Copy:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)

### Step 3: Install Supabase Client

```bash
npm install @supabase/supabase-js
```

### Step 4: Create Supabase Client

Create `utils/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'YOUR_SUPABASE_URL';
const supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Step 5: Database Schema

Run this SQL in Supabase SQL Editor:

```sql
-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT,
  profile_picture TEXT,
  car_make TEXT,
  car_model TEXT,
  car_modifications TEXT,
  has_active_subscription BOOLEAN DEFAULT false,
  subscription_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Friends relationships
CREATE TABLE public.friends (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'blocked'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, friend_id)
);

-- Drift runs
CREATE TABLE public.runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL, -- 'solo', 'online', 'battle', 'tandem'
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  duration FLOAT NOT NULL,
  location_lat FLOAT,
  location_lon FLOAT,
  solo_score JSONB, -- { totalScore, bestComboScore, etc. }
  online_score JSONB, -- { angleScore, lineScore, styleScore, overall }
  telemetry_samples JSONB, -- Array of TelemetrySample
  metadata JSONB, -- { trackId, trackName, battleOpponent, etc. }
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leaderboards
CREATE TABLE public.leaderboards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  run_id UUID REFERENCES public.runs(id) ON DELETE CASCADE,
  leaderboard_type TEXT NOT NULL, -- 'global', 'friends', 'battle', 'tandem'
  score FLOAT NOT NULL,
  rank INTEGER,
  track_id TEXT,
  period_start TIMESTAMPTZ, -- For 30-day resets
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Battle challenges
CREATE TABLE public.battles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  challenger_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  opponent_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'completed', 'expired'
  challenger_run_id UUID REFERENCES public.runs(id),
  opponent_run_id UUID REFERENCES public.runs(id),
  winner_id UUID REFERENCES public.profiles(id),
  track_id TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team tandem sessions
CREATE TABLE public.team_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_lead_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_name TEXT,
  track_id TEXT,
  status TEXT DEFAULT 'lobby', -- 'lobby', 'ready', 'running', 'processing', 'results'
  team_score FLOAT,
  team_size INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team session members
CREATE TABLE public.team_session_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES public.team_sessions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  run_id UUID REFERENCES public.runs(id),
  is_ready BOOLEAN DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, user_id)
);

-- Indexes for performance
CREATE INDEX idx_runs_user_id ON public.runs(user_id);
CREATE INDEX idx_runs_timestamp ON public.runs(timestamp DESC);
CREATE INDEX idx_leaderboards_type_score ON public.leaderboards(leaderboard_type, score DESC);
CREATE INDEX idx_friends_user_id ON public.friends(user_id);
CREATE INDEX idx_friends_friend_id ON public.friends(friend_id);
CREATE INDEX idx_battles_challenger ON public.battles(challenger_id);
CREATE INDEX idx_battles_opponent ON public.battles(opponent_id);

-- Row Level Security (RLS) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_sessions ENABLE ROW LEVEL SECURITY;

-- Policies: Users can read their own data
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Policies: Users can read/write their own runs
CREATE POLICY "Users can view own runs" ON public.runs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own runs" ON public.runs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own runs" ON public.runs
  FOR DELETE USING (auth.uid() = user_id);

-- Policies: Leaderboards are public read, but only own writes
CREATE POLICY "Anyone can view leaderboards" ON public.leaderboards
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own leaderboard entries" ON public.leaderboards
  FOR INSERT WITH CHECK (auth.uid() = user_id);
```

### Step 6: Set Up Authentication

Update `contexts/AuthContext.tsx` to use Supabase:

```typescript
import { supabase } from '@/utils/supabase';

// Replace mock login with:
const login = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  // Load user profile from profiles table
};

// Replace mock signup with:
const signup = async (username: string, email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  if (error) throw error;
  // Create profile in profiles table
};
```

---

## Option 2: Firebase

### Setup Steps

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create new project
3. Enable Authentication (Email/Password)
4. Create Firestore database
5. Install: `npm install firebase`
6. Configure Firebase client

---

## Option 3: Custom Node.js Backend

### Tech Stack
- **Backend**: Node.js + Express (or NestJS)
- **Database**: PostgreSQL (via Supabase/Neon) or MongoDB
- **Real-time**: Socket.io (for Team Tandem)
- **Auth**: JWT tokens
- **Hosting**: Railway, Render, or AWS

### API Endpoints Needed

```
POST   /api/auth/login
POST   /api/auth/signup
POST   /api/auth/reset-password

GET    /api/runs
POST   /api/runs
DELETE /api/runs/:id

GET    /api/leaderboards/:type
POST   /api/leaderboards

GET    /api/friends
POST   /api/friends
DELETE /api/friends/:id

POST   /api/battles/challenge
GET    /api/battles
POST   /api/battles/:id/accept

POST   /api/team-sessions
GET    /api/team-sessions/:id
POST   /api/team-sessions/:id/join
```

---

## Next Steps After Backend Setup

1. **Replace mock auth** in `contexts/AuthContext.tsx`
2. **Create API service** layer (`services/api.ts`)
3. **Update run storage** to sync with backend
4. **Implement leaderboards** API calls
5. **Add friends system** API integration
6. **Set up WebSocket** for Team Tandem (if using custom backend)

---

## Recommended: Start with Supabase

Supabase gives you:
- ✅ Database + Auth in 5 minutes
- ✅ Automatic API
- ✅ Real-time subscriptions
- ✅ Free tier (perfect for MVP)

**Time to MVP**: ~30 minutes

Would you like me to help you implement the Supabase integration?










