-- Quick Check Script - Run this FIRST in Supabase SQL Editor
-- This will show you what auth users and profiles exist

-- ============================================
-- Check Auth Users
-- ============================================
SELECT 
  id,
  email,
  created_at,
  email_confirmed_at
FROM auth.users 
WHERE email LIKE '%@yopmail.com'
ORDER BY email;

-- ============================================
-- Check Profiles
-- ============================================
SELECT 
  id,
  username,
  email,
  car_make,
  car_model,
  has_active_subscription,
  created_at
FROM public.profiles 
WHERE email LIKE '%@yopmail.com'
ORDER BY username;

-- ============================================
-- Check if profiles exist for auth users
-- ============================================
SELECT 
  u.id as auth_id,
  u.email as auth_email,
  p.id as profile_id,
  p.username,
  CASE 
    WHEN p.id IS NULL THEN '❌ NO PROFILE'
    ELSE '✅ HAS PROFILE'
  END as status
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE u.email LIKE '%@yopmail.com'
ORDER BY u.email;


