-- Fix RLS Policy for Profile Creation
-- Run this in Supabase SQL Editor to fix the "violates row-level security policy" error

-- Step 1: Drop the policy if it already exists (to avoid conflicts)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- Step 2: Create the policy to allow users to insert their own profile
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- Step 3: Verify the policy was created
-- You can check by running:
-- SELECT * FROM pg_policies WHERE tablename = 'profiles';










