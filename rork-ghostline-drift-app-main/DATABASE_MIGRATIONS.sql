-- Database Migrations for New Features
-- Run these in Supabase SQL Editor to add missing backend support

-- ============================================
-- 1. Add User Status Fields to Profiles
-- ============================================
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS current_status TEXT DEFAULT 'idle',
ADD COLUMN IF NOT EXISTS current_event_id TEXT;

-- Add index for status queries
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(current_status);
CREATE INDEX IF NOT EXISTS idx_profiles_event_id ON public.profiles(current_event_id);

-- ============================================
-- 2. Create Layouts Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.layouts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  event_id TEXT,
  event_name TEXT,
  track_config JSONB NOT NULL,
  likes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for layouts
CREATE INDEX IF NOT EXISTS idx_layouts_user_id ON public.layouts(user_id);
CREATE INDEX IF NOT EXISTS idx_layouts_event_id ON public.layouts(event_id);
CREATE INDEX IF NOT EXISTS idx_layouts_likes ON public.layouts(likes DESC);
CREATE INDEX IF NOT EXISTS idx_layouts_created_at ON public.layouts(created_at DESC);

-- Row Level Security for layouts
ALTER TABLE public.layouts ENABLE ROW LEVEL SECURITY;

-- Policies: Anyone can view layouts, users can manage their own
-- Drop existing policies first (if they exist) to avoid conflicts
DROP POLICY IF EXISTS "Users can view all layouts" ON public.layouts;
DROP POLICY IF EXISTS "Users can insert own layouts" ON public.layouts;
DROP POLICY IF EXISTS "Users can update own layouts" ON public.layouts;
DROP POLICY IF EXISTS "Users can delete own layouts" ON public.layouts;

-- Create policies
CREATE POLICY "Users can view all layouts" ON public.layouts
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own layouts" ON public.layouts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own layouts" ON public.layouts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own layouts" ON public.layouts
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 3. Update Battles Table RLS
-- ============================================
-- Allow users to update battles they're part of (to submit runs)
-- Drop existing policy first (if it exists)
DROP POLICY IF EXISTS "Users can update own battles" ON public.battles;

-- Create policy
CREATE POLICY "Users can update own battles" ON public.battles
  FOR UPDATE USING (auth.uid() = challenger_id OR auth.uid() = opponent_id);

-- ============================================
-- 4. Verify results_viewed exists in battles
-- ============================================
-- This should already exist, but adding for safety
ALTER TABLE public.battles 
ADD COLUMN IF NOT EXISTS results_viewed TIMESTAMPTZ;

-- Add score columns for battles (needed for battle completion)
ALTER TABLE public.battles 
ADD COLUMN IF NOT EXISTS challenger_score FLOAT,
ADD COLUMN IF NOT EXISTS opponent_score FLOAT;

-- ============================================
-- 5. Add Function to Increment Layout Likes
-- ============================================
CREATE OR REPLACE FUNCTION increment_layout_likes(layout_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.layouts
  SET likes = COALESCE(likes, 0) + 1
  WHERE id = layout_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. Add Trigger to Auto-Update updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger for layouts
DROP TRIGGER IF EXISTS update_layouts_updated_at ON public.layouts;
CREATE TRIGGER update_layouts_updated_at
  BEFORE UPDATE ON public.layouts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 7. Add Index for Battle Queries
-- ============================================
CREATE INDEX IF NOT EXISTS idx_battles_status ON public.battles(status);
CREATE INDEX IF NOT EXISTS idx_battles_expires_at ON public.battles(expires_at);

-- ============================================
-- 8. Add Index for Run Queries by Mode
-- ============================================
CREATE INDEX IF NOT EXISTS idx_runs_mode ON public.runs(mode);
CREATE INDEX IF NOT EXISTS idx_runs_timestamp_mode ON public.runs(timestamp DESC, mode);

