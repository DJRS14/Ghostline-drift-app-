-- Safe Fix for RLS Policy (Non-Destructive)
-- Run this in Supabase SQL Editor

-- This will only create the policy if it doesn't already exist
-- If you get an error saying the policy already exists, that's okay - it means it's already there!

-- Create the policy to allow users to insert their own profile
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);










