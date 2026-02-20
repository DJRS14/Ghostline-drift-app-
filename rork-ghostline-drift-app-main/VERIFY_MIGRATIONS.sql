-- Quick Verification Queries
-- Run these in Supabase SQL Editor to verify migrations succeeded

-- 1. Check if profiles table has new columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('current_status', 'current_event_id');

-- Should return 2 rows:
-- current_status | text
-- current_event_id | text

-- 2. Check if layouts table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'layouts';

-- Should return 1 row:
-- layouts

-- 3. Check if battles table has new columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'battles' 
AND column_name IN ('challenger_score', 'opponent_score', 'results_viewed');

-- Should return 3 rows:
-- challenger_score | double precision
-- opponent_score | double precision
-- results_viewed | timestamp with time zone

-- 4. Check if RLS policies exist for layouts
SELECT policyname, tablename 
FROM pg_policies 
WHERE tablename = 'layouts';

-- Should return 4 policies:
-- Users can view all layouts
-- Users can insert own layouts
-- Users can update own layouts
-- Users can delete own layouts








