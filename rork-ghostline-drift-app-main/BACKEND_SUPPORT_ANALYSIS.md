# Backend Support Analysis

## ✅ Currently Supported Features

### 1. Battle Mode
- ✅ `createBattle()` - Create battle challenges
- ✅ `getBattles()` - Get user's battles
- ✅ `acceptBattle()` - Accept battle challenge
- ✅ `denyBattle()` - Deny battle challenge
- ✅ `getPendingBattleCount()` - Get pending battle notifications
- ✅ `getUserBattleWinRate()` - Calculate win rate
- ✅ `getUnviewedBattleResults()` - Get unviewed results
- ✅ `markBattleResultsViewed()` - Mark results as viewed
- ✅ Database schema includes `results_viewed` field

### 2. Friends System
- ✅ `getFriends()` - Get user's friends
- ✅ `sendFriendRequest()` - Send friend request
- ✅ `acceptFriendRequest()` - Accept friend request
- ✅ Database schema supports friends table

### 3. Runs & Leaderboards
- ✅ `saveRunToCloud()` - Save runs to Supabase
- ✅ `getUserRuns()` - Get user's runs
- ✅ `deleteRunFromCloud()` - Delete runs
- ✅ `getGlobalLeaderboard()` - Get leaderboard
- ✅ `getUserLeaderboardRank()` - Get user rank (supports: global, battle, tandem, team_tandem)
- ✅ `submitToLeaderboard()` - Submit scores

### 4. Profile Management
- ✅ `getCurrentUserProfile()` - Get profile
- ✅ `updateProfile()` - Update profile
- ✅ Database schema supports all profile fields

## ❌ Missing Backend Support

### 1. Battle Completion Logic
**Issue:** No function to update battle with run results and determine winner

**Required:**
- `submitBattleRun()` - Submit run for a battle
- `completeBattle()` - Determine winner when both runs are submitted
- Auto-completion trigger when both `challenger_run_id` and `opponent_run_id` are set

**Impact:** Battles cannot be completed or winners determined

### 2. User Status Storage
**Issue:** Status is only stored locally, not in database

**Required:**
- Add `current_status` field to `profiles` table (TEXT: 'idle', 'drifting', 'event_selection')
- Add `current_event_id` field to `profiles` table (TEXT, nullable)
- `updateUserStatus()` - Update user status
- `getUsersByStatus()` - Get users by status (for finding drivers at events)

**Impact:** Status feature cannot sync across devices or be visible to other users

### 3. Layout Cloud Sync
**Issue:** Layouts are only stored locally (AsyncStorage)

**Required:**
- Create `layouts` table in database
- `saveLayoutToCloud()` - Save layout to Supabase
- `getLayoutsFromCloud()` - Get layouts from Supabase
- `searchLayoutsCloud()` - Search layouts in cloud
- `likeLayout()` - Like a layout (increment likes count)

**Impact:** Layouts cannot be shared or synced across devices

### 4. Battle Update Function
**Issue:** No way to link a run to a battle after completion

**Required:**
- `updateBattleWithRun()` - Link run to battle (challenger_run_id or opponent_run_id)
- Auto-complete battle when both runs are submitted

**Impact:** Battle runs cannot be associated with battle challenges

### 5. Team Tandem Support
**Issue:** Limited backend support for team tandem

**Required:**
- `createTeamSession()` - Create team tandem session
- `joinTeamSession()` - Join team session
- `submitTeamRun()` - Submit run for team session
- `completeTeamSession()` - Calculate team score and complete session

**Impact:** Team tandem mode cannot function properly

## 🔧 Required Database Schema Updates

### Add to profiles table:
```sql
ALTER TABLE public.profiles 
ADD COLUMN current_status TEXT DEFAULT 'idle',
ADD COLUMN current_event_id TEXT;
```

### Create layouts table:
```sql
CREATE TABLE public.layouts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  event_id TEXT,
  event_name TEXT,
  track_config JSONB NOT NULL,
  likes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_layouts_user_id ON public.layouts(user_id);
CREATE INDEX idx_layouts_event_id ON public.layouts(event_id);
CREATE INDEX idx_layouts_likes ON public.layouts(likes DESC);

ALTER TABLE public.layouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all layouts" ON public.layouts
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own layouts" ON public.layouts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own layouts" ON public.layouts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own layouts" ON public.layouts
  FOR DELETE USING (auth.uid() = user_id);
```

### Update battles table RLS:
```sql
-- Allow users to update battles they're part of
CREATE POLICY "Users can update own battles" ON public.battles
  FOR UPDATE USING (auth.uid() = challenger_id OR auth.uid() = opponent_id);
```

## 📋 Priority Fixes

1. **HIGH:** Battle completion logic (blocks battle mode functionality)
2. **HIGH:** Battle update function (needed to link runs to battles)
3. **MEDIUM:** User status storage (needed for status feature)
4. **MEDIUM:** Layout cloud sync (needed for layout sharing)
5. **LOW:** Team tandem support (future feature)








