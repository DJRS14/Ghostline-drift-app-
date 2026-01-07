-- Fix RLS Policy for Profile Search
-- This allows users to search and view other users' profiles (for friend search, battles, etc.)
-- Run this in Supabase SQL Editor

-- Step 1: Drop the existing restrictive SELECT policy
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Step 2: Create a new policy that allows users to view all profiles
-- (This is needed for search, friend requests, battles, etc.)
CREATE POLICY "Users can view all profiles" ON public.profiles
  FOR SELECT 
  USING (true); -- Allow all authenticated users to view profiles

-- Step 3: Keep the INSERT and UPDATE policies as they were (users can only modify their own)
-- These should already exist, but we'll verify they're correct

-- Verify the policies
SELECT 
  policyname, 
  cmd, 
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'profiles'
ORDER BY policyname;

-- Expected result should show:
-- - "Users can view all profiles" (SELECT) - allows viewing any profile
-- - "Users can insert own profile" (INSERT) - only own profile
-- - "Users can update own profile" (UPDATE) - only own profile


