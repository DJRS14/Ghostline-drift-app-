-- GHOSTLINE Database Schema for Supabase
-- Copy and paste this entire file into Supabase SQL Editor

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
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, friend_id)
);

-- Drift runs
CREATE TABLE public.runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  duration FLOAT NOT NULL,
  location_lat FLOAT,
  location_lon FLOAT,
  solo_score JSONB,
  online_score JSONB,
  telemetry_samples JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leaderboards
CREATE TABLE public.leaderboards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  run_id UUID REFERENCES public.runs(id) ON DELETE CASCADE,
  leaderboard_type TEXT NOT NULL,
  score FLOAT NOT NULL,
  rank INTEGER,
  track_id TEXT,
  period_start TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Battle challenges
CREATE TABLE public.battles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  challenger_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  opponent_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending',
  challenger_run_id UUID REFERENCES public.runs(id),
  opponent_run_id UUID REFERENCES public.runs(id),
  winner_id UUID REFERENCES public.profiles(id),
  track_id TEXT,
  expires_at TIMESTAMPTZ,
  results_viewed TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team tandem sessions
CREATE TABLE public.team_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_lead_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_name TEXT,
  track_id TEXT,
  status TEXT DEFAULT 'lobby',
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

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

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

-- Policies: Friends
CREATE POLICY "Users can view own friends" ON public.friends
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can insert own friend requests" ON public.friends
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update friend requests" ON public.friends
  FOR UPDATE USING (auth.uid() = friend_id);

-- Policies: Battles
CREATE POLICY "Users can view own battles" ON public.battles
  FOR SELECT USING (auth.uid() = challenger_id OR auth.uid() = opponent_id);

CREATE POLICY "Users can create battles" ON public.battles
  FOR INSERT WITH CHECK (auth.uid() = challenger_id);

-- Policies: Team sessions
CREATE POLICY "Users can view team sessions" ON public.team_sessions
  FOR SELECT USING (true);

CREATE POLICY "Team leads can create sessions" ON public.team_sessions
  FOR INSERT WITH CHECK (auth.uid() = team_lead_id);

CREATE POLICY "Users can view team members" ON public.team_session_members
  FOR SELECT USING (true);

CREATE POLICY "Users can join team sessions" ON public.team_session_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

