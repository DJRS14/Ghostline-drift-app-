-- Database Migrations for New Features (Safe Version)
-- This version checks if tables exist before modifying them
-- Run this in Supabase SQL Editor

-- ============================================
-- 1. Add User Status Fields to Profiles
-- ============================================
-- Check if profiles table exists first
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    -- Add columns if they don't exist
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'current_status') THEN
      ALTER TABLE public.profiles ADD COLUMN current_status TEXT DEFAULT 'idle';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'current_event_id') THEN
      ALTER TABLE public.profiles ADD COLUMN current_event_id TEXT;
    END IF;
  ELSE
    RAISE NOTICE 'profiles table does not exist. Please run supabase_schema.sql first.';
  END IF;
END $$;

-- Add indexes for status queries (only if columns exist)
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(current_status) WHERE current_status IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_event_id ON public.profiles(current_event_id) WHERE current_event_id IS NOT NULL;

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

-- Drop existing policies if they exist (to avoid conflicts)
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
-- Check if battles table exists
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'battles') THEN
    -- Drop existing policy if it exists
    DROP POLICY IF EXISTS "Users can update own battles" ON public.battles;
    
    -- Create policy to allow users to update battles they're part of
    CREATE POLICY "Users can update own battles" ON public.battles
      FOR UPDATE USING (auth.uid() = challenger_id OR auth.uid() = opponent_id);
  ELSE
    RAISE NOTICE 'battles table does not exist. Please run supabase_schema.sql first.';
  END IF;
END $$;

-- ============================================
-- 4. Verify results_viewed exists in battles
-- ============================================
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'battles') THEN
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'battles' AND column_name = 'results_viewed') THEN
      ALTER TABLE public.battles ADD COLUMN results_viewed TIMESTAMPTZ;
    END IF;
    
    -- Add challenger_score and opponent_score if they don't exist
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'battles' AND column_name = 'challenger_score') THEN
      ALTER TABLE public.battles ADD COLUMN challenger_score FLOAT;
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'battles' AND column_name = 'opponent_score') THEN
      ALTER TABLE public.battles ADD COLUMN opponent_score FLOAT;
    END IF;
  END IF;
END $$;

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
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'battles') THEN
    CREATE INDEX IF NOT EXISTS idx_battles_status ON public.battles(status);
    CREATE INDEX IF NOT EXISTS idx_battles_expires_at ON public.battles(expires_at);
  END IF;
END $$;

-- ============================================
-- 8. Add Index for Run Queries by Mode
-- ============================================
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'runs') THEN
    CREATE INDEX IF NOT EXISTS idx_runs_mode ON public.runs(mode);
    CREATE INDEX IF NOT EXISTS idx_runs_timestamp_mode ON public.runs(timestamp DESC, mode);
  END IF;
END $$;

-- ============================================
-- Success Message
-- ============================================
DO $$
BEGIN
  RAISE NOTICE 'Migration completed successfully!';
  RAISE NOTICE 'New columns added to profiles: current_status, current_event_id';
  RAISE NOTICE 'New table created: layouts';
  RAISE NOTICE 'RLS policies and indexes created';
END $$;








