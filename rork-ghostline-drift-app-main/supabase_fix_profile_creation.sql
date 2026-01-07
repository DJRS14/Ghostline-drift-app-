-- Fix Profile Creation During Signup
-- Run this in Supabase SQL Editor

-- Allow users to insert their own profile during signup
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- If the policy already exists, drop it first:
-- DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
-- Then run the CREATE POLICY above










