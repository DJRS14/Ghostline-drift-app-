-- Check RLS Policies for Profiles Table
-- Run this to verify the INSERT policy exists

-- Check all policies on profiles table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'profiles'
ORDER BY policyname;

-- Expected output should include:
-- - "Users can view own profile" (SELECT)
-- - "Users can insert own profile" (INSERT)  <-- THIS ONE IS CRITICAL
-- - "Users can update own profile" (UPDATE)










