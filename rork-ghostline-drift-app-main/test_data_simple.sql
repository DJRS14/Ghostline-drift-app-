-- GHOSTLINE Test Data Script (Simplified)
-- Run this in Supabase SQL Editor
-- This script will create profiles for existing auth users and populate test data

-- ============================================
-- STEP 1: Check existing auth users
-- ============================================
-- First, let's see what auth users exist
SELECT id, email, created_at 
FROM auth.users 
WHERE email LIKE '%@yopmail.com'
ORDER BY email;

-- ============================================
-- STEP 2: Temporarily disable RLS
-- ============================================
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.runs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboards DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.battles DISABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 3: Create/Update Profiles for Auth Users
-- ============================================
-- This will create profiles for all @yopmail.com users
INSERT INTO public.profiles (id, username, email, car_make, car_model, car_modifications, has_active_subscription, created_at)
SELECT 
  u.id,
  CASE 
    WHEN u.email = 'driftking@yopmail.com' THEN 'DriftKing'
    WHEN u.email = 'speeddemon@yopmail.com' THEN 'SpeedDemon'
    WHEN u.email = 'anglemaster@yopmail.com' THEN 'AngleMaster'
    WHEN u.email = 'slidepro@yopmail.com' THEN 'SlidePro'
    WHEN u.email = 'driftqueen@yopmail.com' THEN 'DriftQueen'
    WHEN u.email = 'smokeshow@yopmail.com' THEN 'SmokeShow'
    WHEN u.email = 'tireburner@yopmail.com' THEN 'TireBurner'
    WHEN u.email = 'driftlord@yopmail.com' THEN 'DriftLord'
    WHEN u.email = 'sidewayssam@yopmail.com' THEN 'SidewaysSam'
    WHEN u.email = 'driftninja@yopmail.com' THEN 'DriftNinja'
    ELSE SPLIT_PART(u.email, '@', 1) -- Use email prefix as fallback
  END as username,
  u.email,
  CASE 
    WHEN u.email = 'driftking@yopmail.com' THEN 'Nissan'
    WHEN u.email = 'speeddemon@yopmail.com' THEN 'Toyota'
    WHEN u.email = 'anglemaster@yopmail.com' THEN 'Mazda'
    WHEN u.email = 'slidepro@yopmail.com' THEN 'BMW'
    WHEN u.email = 'driftqueen@yopmail.com' THEN 'Nissan'
    WHEN u.email = 'smokeshow@yopmail.com' THEN 'Toyota'
    WHEN u.email = 'tireburner@yopmail.com' THEN 'Ford'
    WHEN u.email = 'driftlord@yopmail.com' THEN 'Nissan'
    WHEN u.email = 'sidewayssam@yopmail.com' THEN 'Mazda'
    WHEN u.email = 'driftninja@yopmail.com' THEN 'Subaru'
  END as car_make,
  CASE 
    WHEN u.email = 'driftking@yopmail.com' THEN '350Z'
    WHEN u.email = 'speeddemon@yopmail.com' THEN 'AE86'
    WHEN u.email = 'anglemaster@yopmail.com' THEN 'RX-7'
    WHEN u.email = 'slidepro@yopmail.com' THEN 'E46'
    WHEN u.email = 'driftqueen@yopmail.com' THEN 'S13'
    WHEN u.email = 'smokeshow@yopmail.com' THEN 'Supra'
    WHEN u.email = 'tireburner@yopmail.com' THEN 'Mustang'
    WHEN u.email = 'driftlord@yopmail.com' THEN '240SX'
    WHEN u.email = 'sidewayssam@yopmail.com' THEN 'Miata'
    WHEN u.email = 'driftninja@yopmail.com' THEN 'BRZ'
  END as car_model,
  CASE 
    WHEN u.email = 'driftking@yopmail.com' THEN 'Welded diff, coilovers'
    WHEN u.email = 'speeddemon@yopmail.com' THEN 'Engine swap, LSD'
    WHEN u.email = 'anglemaster@yopmail.com' THEN 'Turbo upgrade, suspension'
    WHEN u.email = 'slidepro@yopmail.com' THEN 'Angle kit, coilovers'
    WHEN u.email = 'driftqueen@yopmail.com' THEN 'SR20 swap, mods'
    WHEN u.email = 'smokeshow@yopmail.com' THEN 'Big turbo, built engine'
    WHEN u.email = 'tireburner@yopmail.com' THEN 'Supercharger, suspension'
    WHEN u.email = 'driftlord@yopmail.com' THEN 'KA-T swap, angle kit'
    WHEN u.email = 'sidewayssam@yopmail.com' THEN 'Turbo, roll bar'
    WHEN u.email = 'driftninja@yopmail.com' THEN 'Supercharger, coilovers'
  END as car_modifications,
  CASE 
    WHEN u.email IN ('driftking@yopmail.com', 'speeddemon@yopmail.com', 'slidepro@yopmail.com', 'smokeshow@yopmail.com', 'driftlord@yopmail.com', 'driftninja@yopmail.com') THEN true
    ELSE false
  END as has_active_subscription,
  u.created_at
FROM auth.users u
WHERE u.email LIKE '%@yopmail.com'
ON CONFLICT (id) DO UPDATE SET
  username = EXCLUDED.username,
  email = EXCLUDED.email,
  car_make = EXCLUDED.car_make,
  car_model = EXCLUDED.car_model,
  car_modifications = EXCLUDED.car_modifications,
  has_active_subscription = EXCLUDED.has_active_subscription,
  updated_at = NOW();

-- ============================================
-- STEP 4: Verify Profiles Created
-- ============================================
SELECT id, username, email, car_make, car_model, has_active_subscription 
FROM public.profiles 
WHERE email LIKE '%@yopmail.com'
ORDER BY username;

-- ============================================
-- STEP 5: Create Test Runs
-- ============================================
DO $$
DECLARE
  user1_id UUID;
  user2_id UUID;
  user3_id UUID;
  user4_id UUID;
  user5_id UUID;
  run1_id UUID;
  run2_id UUID;
BEGIN
  -- Get user IDs from profiles
  SELECT id INTO user1_id FROM public.profiles WHERE username = 'DriftKing';
  SELECT id INTO user2_id FROM public.profiles WHERE username = 'SpeedDemon';
  SELECT id INTO user3_id FROM public.profiles WHERE username = 'AngleMaster';
  SELECT id INTO user4_id FROM public.profiles WHERE username = 'SlidePro';
  SELECT id INTO user5_id FROM public.profiles WHERE username = 'DriftQueen';

  -- Only create runs if we have valid user IDs
  IF user1_id IS NOT NULL THEN
    -- Create solo runs with scores
    INSERT INTO public.runs (id, user_id, mode, timestamp, duration, location_lat, location_lon, solo_score, online_score, telemetry_samples, metadata)
    VALUES
      -- DriftKing runs
      (gen_random_uuid(), user1_id, 'solo', NOW() - INTERVAL '1 day', 45.5, 34.0522, -118.2437, 
       '{"totalScore": 125000, "bestComboScore": 35000, "longestDriftTime": 8.5, "maxSpeed": 85, "maxAngle": 45, "totalTransitions": 12}'::jsonb,
       NULL, '[]'::jsonb, '{"trackName": "Test Track 1"}'::jsonb),
      (gen_random_uuid(), user1_id, 'solo', NOW() - INTERVAL '2 days', 42.3, 34.0522, -118.2437,
       '{"totalScore": 118000, "bestComboScore": 32000, "longestDriftTime": 7.8, "maxSpeed": 82, "maxAngle": 43, "totalTransitions": 11}'::jsonb,
       NULL, '[]'::jsonb, '{"trackName": "Test Track 1"}'::jsonb),
      
      -- SpeedDemon runs
      (gen_random_uuid(), user2_id, 'solo', NOW() - INTERVAL '3 hours', 48.2, 34.0522, -118.2437,
       '{"totalScore": 132000, "bestComboScore": 38000, "longestDriftTime": 9.2, "maxSpeed": 88, "maxAngle": 47, "totalTransitions": 14}'::jsonb,
       NULL, '[]'::jsonb, '{"trackName": "Test Track 2"}'::jsonb),
      (gen_random_uuid(), user2_id, 'battle', NOW() - INTERVAL '5 hours', 44.1, 34.0522, -118.2437,
       NULL,
       '{"angleScore": 85, "lineScore": 78, "styleScore": 82, "overall": 82}'::jsonb, '[]'::jsonb, '{"trackName": "Battle Track"}'::jsonb),
      
      -- AngleMaster runs
      (gen_random_uuid(), user3_id, 'solo', NOW() - INTERVAL '6 hours', 40.8, 34.0522, -118.2437,
       '{"totalScore": 110000, "bestComboScore": 30000, "longestDriftTime": 7.5, "maxSpeed": 80, "maxAngle": 50, "totalTransitions": 10}'::jsonb,
       NULL, '[]'::jsonb, '{"trackName": "Test Track 3"}'::jsonb),
      
      -- SlidePro runs
      (gen_random_uuid(), user4_id, 'solo', NOW() - INTERVAL '1 hour', 46.7, 34.0522, -118.2437,
       '{"totalScore": 128000, "bestComboScore": 36000, "longestDriftTime": 8.8, "maxSpeed": 86, "maxAngle": 46, "totalTransitions": 13}'::jsonb,
       NULL, '[]'::jsonb, '{"trackName": "Test Track 1"}'::jsonb),
      (gen_random_uuid(), user4_id, 'battle', NOW() - INTERVAL '4 hours', 43.5, 34.0522, -118.2437,
       NULL,
       '{"angleScore": 88, "lineScore": 80, "styleScore": 85, "overall": 84}'::jsonb, '[]'::jsonb, '{"trackName": "Battle Track"}'::jsonb),
      
      -- DriftQueen runs
      (gen_random_uuid(), user5_id, 'solo', NOW() - INTERVAL '2 hours', 41.9, 34.0522, -118.2437,
       '{"totalScore": 115000, "bestComboScore": 33000, "longestDriftTime": 8.0, "maxSpeed": 83, "maxAngle": 44, "totalTransitions": 11}'::jsonb,
       NULL, '[]'::jsonb, '{"trackName": "Test Track 2"}'::jsonb);
  END IF;
END $$;

-- ============================================
-- STEP 6: Create More Test Runs for All Users
-- ============================================
DO $$
DECLARE
  user_rec RECORD;
  mode_types TEXT[] := ARRAY['solo', 'battle', 'tandem'];
  run_mode TEXT;
  j INTEGER;
BEGIN
  -- Create additional runs for each user
  FOR user_rec IN SELECT id FROM public.profiles WHERE email LIKE '%@yopmail.com' LOOP
    run_mode := mode_types[1 + (random() * 2)::INTEGER]; -- Random mode
    
    -- Create 3-5 runs per user
    FOR j IN 1..(3 + (random() * 2)::INTEGER) LOOP
      INSERT INTO public.runs (user_id, mode, timestamp, duration, location_lat, location_lon, solo_score, online_score, telemetry_samples, metadata)
      VALUES (
        user_rec.id,
        run_mode,
        NOW() - (j || ' days')::INTERVAL,
        40 + (j * 2.5) + (random() * 10),
        34.0522 + (random() * 0.1) - 0.05,
        -118.2437 + (random() * 0.1) - 0.05,
        CASE 
          WHEN run_mode = 'solo' THEN 
            jsonb_build_object(
              'totalScore', (100000 + (j * 5000) + (random() * 20000))::INTEGER,
              'bestComboScore', (25000 + (j * 2000) + (random() * 10000))::INTEGER,
              'longestDriftTime', 6.0 + (j * 0.5) + (random() * 3),
              'maxSpeed', (75 + (j * 2) + (random() * 10))::INTEGER,
              'maxAngle', (40 + (j * 1) + (random() * 10))::INTEGER,
              'totalTransitions', (8 + (j * 1) + (random() * 5))::INTEGER
            )
          ELSE NULL
        END,
        CASE 
          WHEN run_mode IN ('battle', 'tandem') THEN 
            jsonb_build_object(
              'angleScore', (70 + (j * 2) + (random() * 15))::INTEGER,
              'lineScore', (65 + (j * 2) + (random() * 15))::INTEGER,
              'styleScore', (70 + (j * 2) + (random() * 15))::INTEGER,
              'overall', (68 + (j * 2) + (random() * 15))::INTEGER
            )
          ELSE NULL
        END,
        '[]'::jsonb,
        jsonb_build_object('trackName', 'Test Track ' || (1 + (random() * 4)::INTEGER))
      );
    END LOOP;
  END LOOP;
END $$;

-- ============================================
-- STEP 7: Create Friend Relationships
-- ============================================
DO $$
DECLARE
  user1_id UUID;
  user2_id UUID;
  user3_id UUID;
  user4_id UUID;
  user5_id UUID;
  user6_id UUID;
  user7_id UUID;
  user8_id UUID;
  user9_id UUID;
  user10_id UUID;
BEGIN
  -- Get all user IDs
  SELECT id INTO user1_id FROM public.profiles WHERE username = 'DriftKing';
  SELECT id INTO user2_id FROM public.profiles WHERE username = 'SpeedDemon';
  SELECT id INTO user3_id FROM public.profiles WHERE username = 'AngleMaster';
  SELECT id INTO user4_id FROM public.profiles WHERE username = 'SlidePro';
  SELECT id INTO user5_id FROM public.profiles WHERE username = 'DriftQueen';
  SELECT id INTO user6_id FROM public.profiles WHERE username = 'SmokeShow';
  SELECT id INTO user7_id FROM public.profiles WHERE username = 'TireBurner';
  SELECT id INTO user8_id FROM public.profiles WHERE username = 'DriftLord';
  SELECT id INTO user9_id FROM public.profiles WHERE username = 'SidewaysSam';
  SELECT id INTO user10_id FROM public.profiles WHERE username = 'DriftNinja';

  -- Only create friends if we have valid user IDs
  IF user1_id IS NOT NULL AND user2_id IS NOT NULL THEN
    -- Create friend relationships (accepted)
    INSERT INTO public.friends (user_id, friend_id, status, created_at)
    VALUES
      -- DriftKing's friends
      (user1_id, user2_id, 'accepted', NOW() - INTERVAL '5 days'),
      (user1_id, user3_id, 'accepted', NOW() - INTERVAL '3 days'),
      (user1_id, user4_id, 'accepted', NOW() - INTERVAL '2 days'),
      -- SpeedDemon's friends
      (user2_id, user1_id, 'accepted', NOW() - INTERVAL '5 days'),
      (user2_id, user5_id, 'accepted', NOW() - INTERVAL '4 days'),
      (user2_id, user6_id, 'accepted', NOW() - INTERVAL '1 day'),
      -- AngleMaster's friends
      (user3_id, user1_id, 'accepted', NOW() - INTERVAL '3 days'),
      (user3_id, user7_id, 'accepted', NOW() - INTERVAL '2 days'),
      -- SlidePro's friends
      (user4_id, user1_id, 'accepted', NOW() - INTERVAL '2 days'),
      (user4_id, user8_id, 'accepted', NOW() - INTERVAL '1 day'),
      -- DriftQueen's friends
      (user5_id, user2_id, 'accepted', NOW() - INTERVAL '4 days'),
      (user5_id, user9_id, 'accepted', NOW() - INTERVAL '3 days'),
      -- Pending friend requests
      (user6_id, user1_id, 'pending', NOW() - INTERVAL '12 hours'),
      (user7_id, user2_id, 'pending', NOW() - INTERVAL '6 hours'),
      (user8_id, user3_id, 'pending', NOW() - INTERVAL '3 hours')
    ON CONFLICT (user_id, friend_id) DO NOTHING;
  END IF;
END $$;

-- ============================================
-- STEP 8: Create Battle Challenges
-- ============================================
DO $$
DECLARE
  user1_id UUID;
  user2_id UUID;
  user3_id UUID;
  user4_id UUID;
  user5_id UUID;
  run1_id UUID;
  run2_id UUID;
BEGIN
  -- Get user IDs
  SELECT id INTO user1_id FROM public.profiles WHERE username = 'DriftKing';
  SELECT id INTO user2_id FROM public.profiles WHERE username = 'SpeedDemon';
  SELECT id INTO user3_id FROM public.profiles WHERE username = 'AngleMaster';
  SELECT id INTO user4_id FROM public.profiles WHERE username = 'SlidePro';
  SELECT id INTO user5_id FROM public.profiles WHERE username = 'DriftQueen';

  -- Get some run IDs for completed battles
  SELECT id INTO run1_id FROM public.runs WHERE user_id = user2_id AND mode = 'battle' LIMIT 1;
  SELECT id INTO run2_id FROM public.runs WHERE user_id = user4_id AND mode = 'battle' LIMIT 1;

  -- Only create battles if we have valid user IDs
  IF user1_id IS NOT NULL AND user2_id IS NOT NULL THEN
    -- Create battles
    INSERT INTO public.battles (id, challenger_id, opponent_id, status, challenger_run_id, opponent_run_id, winner_id, track_id, expires_at, created_at)
    VALUES
      -- Pending battle
      (gen_random_uuid(), user1_id, user2_id, 'pending', NULL, NULL, NULL, 'test-track-1', NOW() + INTERVAL '20 hours', NOW() - INTERVAL '4 hours'),
      -- Accepted battle (in progress)
      (gen_random_uuid(), user3_id, user4_id, 'accepted', NULL, NULL, NULL, 'test-track-2', NOW() + INTERVAL '18 hours', NOW() - INTERVAL '6 hours'),
      -- Completed battle (SpeedDemon won)
      (gen_random_uuid(), user2_id, user4_id, 'completed', run1_id, run2_id, user2_id, 'test-track-3', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '2 days'),
      -- Pending battle (expiring soon)
      (gen_random_uuid(), user5_id, user1_id, 'pending', NULL, NULL, NULL, 'test-track-1', NOW() + INTERVAL '2 hours', NOW() - INTERVAL '22 hours')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- ============================================
-- STEP 9: Create Leaderboard Entries
-- ============================================
DO $$
DECLARE
  run_rec RECORD;
  rank_counter INTEGER := 1;
BEGIN
  -- Add leaderboard entries for top solo runs
  FOR run_rec IN 
    SELECT r.id, r.user_id, (r.solo_score->>'totalScore')::INTEGER as score
    FROM public.runs r
    WHERE r.mode = 'solo' AND r.solo_score IS NOT NULL
    ORDER BY (r.solo_score->>'totalScore')::INTEGER DESC
    LIMIT 20
  LOOP
    INSERT INTO public.leaderboards (user_id, run_id, leaderboard_type, score, rank, created_at)
    VALUES (run_rec.user_id, run_rec.id, 'global', run_rec.score, rank_counter, NOW())
    ON CONFLICT DO NOTHING;
    rank_counter := rank_counter + 1;
  END LOOP;

  -- Add battle leaderboard entries
  rank_counter := 1;
  FOR run_rec IN 
    SELECT r.id, r.user_id, (r.online_score->>'overall')::INTEGER as score
    FROM public.runs r
    WHERE r.mode = 'battle' AND r.online_score IS NOT NULL
    ORDER BY (r.online_score->>'overall')::INTEGER DESC
    LIMIT 10
  LOOP
    INSERT INTO public.leaderboards (user_id, run_id, leaderboard_type, score, rank, created_at)
    VALUES (run_rec.user_id, run_rec.id, 'battle', run_rec.score, rank_counter, NOW())
    ON CONFLICT DO NOTHING;
    rank_counter := rank_counter + 1;
  END LOOP;
END $$;

-- ============================================
-- STEP 10: Re-enable RLS
-- ============================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================
-- Run these to verify the test data:

-- Check profiles
SELECT username, email, car_make, car_model, has_active_subscription 
FROM public.profiles 
WHERE email LIKE '%@yopmail.com'
ORDER BY username;

-- Check runs count
SELECT mode, COUNT(*) as count 
FROM public.runs 
GROUP BY mode;

-- Check friends
SELECT 
  p1.username as user,
  p2.username as friend,
  f.status
FROM public.friends f
JOIN public.profiles p1 ON f.user_id = p1.id
JOIN public.profiles p2 ON f.friend_id = p2.id
ORDER BY p1.username, f.status;

-- Check battles
SELECT 
  c.username as challenger,
  o.username as opponent,
  b.status,
  b.track_id
FROM public.battles b
JOIN public.profiles c ON b.challenger_id = c.id
JOIN public.profiles o ON b.opponent_id = o.id
ORDER BY b.created_at DESC;

-- Check leaderboards
SELECT 
  p.username,
  l.leaderboard_type,
  l.score,
  l.rank
FROM public.leaderboards l
JOIN public.profiles p ON l.user_id = p.id
ORDER BY l.leaderboard_type, l.rank;


