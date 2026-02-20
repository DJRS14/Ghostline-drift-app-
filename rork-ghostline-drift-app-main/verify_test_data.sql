-- Verify All Test Data - Run this in Supabase SQL Editor
-- This will show you what test data exists

-- ============================================
-- 1. Profiles Summary
-- ============================================
SELECT 
  COUNT(*) as total_profiles,
  COUNT(CASE WHEN has_active_subscription THEN 1 END) as subscribers,
  COUNT(CASE WHEN NOT has_active_subscription THEN 1 END) as free_users
FROM public.profiles 
WHERE email LIKE '%@yopmail.com';

-- ============================================
-- 2. Runs Summary
-- ============================================
SELECT 
  mode,
  COUNT(*) as run_count,
  COUNT(DISTINCT user_id) as unique_users
FROM public.runs
GROUP BY mode
ORDER BY mode;

-- ============================================
-- 3. Friends Summary
-- ============================================
SELECT 
  status,
  COUNT(*) as count
FROM public.friends
GROUP BY status
ORDER BY status;

-- List all friend relationships
SELECT 
  p1.username as user,
  p2.username as friend,
  f.status,
  f.created_at
FROM public.friends f
JOIN public.profiles p1 ON f.user_id = p1.id
JOIN public.profiles p2 ON f.friend_id = p2.id
WHERE p1.email LIKE '%@yopmail.com' OR p2.email LIKE '%@yopmail.com'
ORDER BY p1.username, f.status;

-- ============================================
-- 4. Battles Summary
-- ============================================
SELECT 
  status,
  COUNT(*) as count
FROM public.battles
GROUP BY status
ORDER BY status;

-- List all battles
SELECT 
  c.username as challenger,
  o.username as opponent,
  b.status,
  b.track_id,
  b.expires_at,
  CASE 
    WHEN b.expires_at < NOW() THEN '⚠️ EXPIRED'
    WHEN b.expires_at < NOW() + INTERVAL '2 hours' THEN '⏰ EXPIRING SOON'
    ELSE '✅ ACTIVE'
  END as expiration_status
FROM public.battles b
JOIN public.profiles c ON b.challenger_id = c.id
JOIN public.profiles o ON b.opponent_id = o.id
ORDER BY b.created_at DESC;

-- ============================================
-- 5. Leaderboards Summary
-- ============================================
SELECT 
  leaderboard_type,
  COUNT(*) as entries,
  COUNT(DISTINCT user_id) as unique_users,
  MIN(rank) as top_rank,
  MAX(rank) as bottom_rank
FROM public.leaderboards
GROUP BY leaderboard_type
ORDER BY leaderboard_type;

-- Top 10 Global Leaderboard
SELECT 
  p.username,
  l.score,
  l.rank,
  l.created_at
FROM public.leaderboards l
JOIN public.profiles p ON l.user_id = p.id
WHERE l.leaderboard_type = 'global'
ORDER BY l.rank
LIMIT 10;

-- Top 10 Battle Leaderboard
SELECT 
  p.username,
  l.score,
  l.rank,
  l.created_at
FROM public.leaderboards l
JOIN public.profiles p ON l.user_id = p.id
WHERE l.leaderboard_type = 'battle'
ORDER BY l.rank
LIMIT 10;

-- ============================================
-- 6. User Activity Summary
-- ============================================
SELECT 
  p.username,
  p.email,
  COUNT(DISTINCT r.id) as total_runs,
  COUNT(DISTINCT CASE WHEN r.mode = 'solo' THEN r.id END) as solo_runs,
  COUNT(DISTINCT CASE WHEN r.mode = 'battle' THEN r.id END) as battle_runs,
  COUNT(DISTINCT CASE WHEN r.mode = 'tandem' THEN r.id END) as tandem_runs,
  COUNT(DISTINCT f1.friend_id) + COUNT(DISTINCT f2.user_id) as total_friends
FROM public.profiles p
LEFT JOIN public.runs r ON p.id = r.user_id
LEFT JOIN public.friends f1 ON p.id = f1.user_id AND f1.status = 'accepted'
LEFT JOIN public.friends f2 ON p.id = f2.friend_id AND f2.status = 'accepted'
WHERE p.email LIKE '%@yopmail.com'
GROUP BY p.id, p.username, p.email
ORDER BY total_runs DESC, p.username;


