# Test Data Setup Guide

This guide explains how to populate your Supabase database with test data for the GHOSTLINE app.

## Overview

The test data includes:
- **10 test users** with emails ending in `@yopmail.com`
- **Test password**: `Test123!` (for all users)
- **User profiles** with car information
- **Drift runs** with scores (solo, battle, tandem modes)
- **Friend relationships** (accepted and pending)
- **Battle challenges** (pending, accepted, completed)
- **Leaderboard entries** (global, battle, tandem)

## Step 1: Create Auth Users

You have three options to create the auth users:

### Option A: Supabase Dashboard (Easiest)

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** > **Users**
3. Click **"Add User"** for each test user:
   - **DriftKing**: `driftking@yopmail.com` / `Test123!`
   - **SpeedDemon**: `speeddemon@yopmail.com` / `Test123!`
   - **AngleMaster**: `anglemaster@yopmail.com` / `Test123!`
   - **SlidePro**: `slidepro@yopmail.com` / `Test123!`
   - **DriftQueen**: `driftqueen@yopmail.com` / `Test123!`
   - **SmokeShow**: `smokeshow@yopmail.com` / `Test123!`
   - **TireBurner**: `tireburner@yopmail.com` / `Test123!`
   - **DriftLord**: `driftlord@yopmail.com` / `Test123!`
   - **SidewaysSam**: `sidewayssam@yopmail.com` / `Test123!`
   - **DriftNinja**: `driftninja@yopmail.com` / `Test123!`

4. Make sure to check **"Auto Confirm User"** for each user

### Option B: Using Node.js Script

1. Install dependencies (if needed):
   ```bash
   npm install
   ```

2. Set environment variables:
   ```bash
   export SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
   export SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"
   ```

3. Run the script:
   ```bash
   node create_test_users.js
   ```

   **Note**: Get your Service Role Key from Supabase Dashboard > Settings > API > `service_role` key (keep this secret!)

### Option C: Using Supabase Admin API (cURL)

For each user, run:

```bash
curl -X POST 'https://YOUR_PROJECT.supabase.co/auth/v1/admin/users' \
  -H "apikey: YOUR_SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "driftking@yopmail.com",
    "password": "Test123!",
    "email_confirm": true,
    "user_metadata": {
      "username": "DriftKing"
    }
  }'
```

Repeat for all 10 users.

## Step 2: Update Profiles with Auth User IDs

After creating auth users, you need to link them to profiles. Run this SQL in Supabase SQL Editor:

```sql
-- Link profiles to auth users by email
UPDATE public.profiles p
SET id = u.id
FROM auth.users u
WHERE LOWER(p.email) = LOWER(u.email)
  AND p.email LIKE '%@yopmail.com';
```

## Step 3: Run Test Data SQL Script

1. Open Supabase Dashboard > **SQL Editor**
2. Copy and paste the entire contents of `test_data.sql`
3. Click **"Run"** to execute

The script will:
- Create profiles for all test users
- Create test runs with scores
- Create friend relationships
- Create battle challenges
- Create leaderboard entries
- Temporarily disable RLS for insertion, then re-enable it

## Step 4: Verify Test Data

Run these queries in Supabase SQL Editor to verify:

```sql
-- Check profiles
SELECT username, email, car_make, car_model, has_active_subscription 
FROM public.profiles 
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
```

## Test Users Summary

| Username | Email | Password | Subscription |
|----------|-------|----------|--------------|
| DriftKing | driftking@yopmail.com | Test123! | ✅ Active |
| SpeedDemon | speeddemon@yopmail.com | Test123! | ✅ Active |
| AngleMaster | anglemaster@yopmail.com | Test123! | ❌ Inactive |
| SlidePro | slidepro@yopmail.com | Test123! | ✅ Active |
| DriftQueen | driftqueen@yopmail.com | Test123! | ❌ Inactive |
| SmokeShow | smokeshow@yopmail.com | Test123! | ✅ Active |
| TireBurner | tireburner@yopmail.com | Test123! | ❌ Inactive |
| DriftLord | driftlord@yopmail.com | Test123! | ✅ Active |
| SidewaysSam | sidewayssam@yopmail.com | Test123! | ❌ Inactive |
| DriftNinja | driftninja@yopmail.com | Test123! | ✅ Active |

## Troubleshooting

### "User already exists" error
- The user already exists in auth.users. Skip that user or delete it first.

### "Profile ID mismatch" error
- Make sure you've run Step 2 to link profiles to auth users.

### "RLS policy violation" error
- The script temporarily disables RLS. If you see this, make sure the script completed fully.

### "Foreign key constraint" error
- Make sure auth users are created before running the test_data.sql script.

## Notes

- All test users use the same password: `Test123!`
- All emails end with `@yopmail.com` (a disposable email service)
- Test data includes realistic scores, friend relationships, and battle challenges
- Some users have active subscriptions, others don't (for testing subscription features)
- The script creates a variety of run types (solo, battle, tandem) with different scores


