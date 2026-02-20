-- FINAL FIX: RLS Policy for Profile Creation
-- Run this in Supabase SQL Editor to fix the INSERT policy error

-- Step 1: Check if the policy exists
SELECT policyname, cmd, with_check 
FROM pg_policies 
WHERE tablename = 'profiles' AND policyname = 'Users can insert own profile';

-- Step 2: If the above returns no rows, create the policy
-- If it returns a row, the policy exists but might be wrong - drop and recreate it

-- Drop the policy if it exists (to recreate it correctly)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- Create the correct INSERT policy
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- Step 3: Verify it was created
SELECT policyname, cmd, with_check 
FROM pg_policies 
WHERE tablename = 'profiles' AND policyname = 'Users can insert own profile';

-- Expected result: Should show one row with:
-- policyname: "Users can insert own profile"
-- cmd: "INSERT"
-- with_check: "((auth.uid())::uuid = id)"










