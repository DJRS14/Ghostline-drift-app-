# Prerequisite Checklist - Before Starting New Phases

## ✅ Completed Prerequisites

### Backend Support
- [x] All API functions implemented (`services/api.ts`)
- [x] Battle completion logic (`submitBattleRun`)
- [x] User status storage (`updateUserStatus`, `getUsersByStatus`)
- [x] Layout cloud sync (`saveLayoutToCloud`, `getLayoutsFromCloud`, etc.)
- [x] Team tandem functions (`createTeamSession`, `joinTeamSession`, etc.)
- [x] Database migration SQL created (`DATABASE_MIGRATIONS.sql`)

### Frontend Integration
- [x] Battle run submission integrated into scoring screen
- [x] Status updates integrated into status screen
- [x] Layout storage service with cloud sync
- [x] User profile interface updated with status fields

### Core Features
- [x] Home screen rotating best score
- [x] Status feature in bottom bar
- [x] Live telemetry updates
- [x] Basic layout selection in scoring

## ⚠️ Required Before Starting New Phases

### 1. Database Migrations (CRITICAL)
**Status:** ⚠️ **NOT YET RUN**

**Action Required:**
1. Open Supabase Dashboard → SQL Editor
2. Copy entire contents of `DATABASE_MIGRATIONS.sql`
3. Paste and execute in SQL Editor
4. Verify tables created:
   - `profiles` table has `current_status` and `current_event_id` columns
   - `layouts` table exists
   - RLS policies are active

**Impact:** Without this, status updates and layout sync will fail

### 2. Site Lap Feature (Phase 9) - FOUNDATIONAL
**Status:** ❌ **NOT STARTED**

**Why Critical:**
- Needed by Phase 5 (Drift Scoring) - layout creation
- Needed by Phase 6 (Battle Mode) - layout selection
- Needed by Phase 7-8 (Tandem Modes) - layout requirement

**Recommendation:** Start Phase 9 first before continuing with other phases

## 📋 Phase Readiness Matrix

### Ready to Start (Prerequisites Met)
- ✅ **Phase 1:** Foundation & UI Polish (60% complete, can finish)
- ✅ **Phase 2:** Home Screen Enhancements (prerequisites met)
- ✅ **Phase 3:** Status Feature (DONE)
- ✅ **Phase 4:** Live Telemetry Updates (DONE)
- ✅ **Phase 10:** Leaderboards Updates (can start)
- ✅ **Phase 11:** Run History Updates (can start)
- ✅ **Phase 12:** Camera Overlay Updates (partially done, can continue)
- ✅ **Phase 13:** Profile Page Overhaul (can start)

### Needs Site Lap First
- ⚠️ **Phase 5:** Drift Scoring Overhaul (needs layout creation)
- ⚠️ **Phase 6:** Battle Mode Overhaul (needs layout system)
- ⚠️ **Phase 7:** Tandem Mode (needs layout system)
- ⚠️ **Phase 8:** Team Tandem Mode (needs layout system)

### Needs Friends System
- ⚠️ **Phase 14:** Friends System Overhaul (can start independently)

## 🎯 Recommended Starting Order

### Option 1: Complete Foundation First
1. **Run Database Migrations** (5 minutes)
2. **Complete Phase 1** (finish remaining items)
3. **Phase 9: Site Lap** (foundational, enables other phases)
4. **Phase 2: Home Screen** (quick wins)
5. **Phase 5: Drift Scoring** (now that layouts exist)
6. **Phase 6: Battle Mode** (now that layouts exist)

### Option 2: Parallel Development
1. **Run Database Migrations** (5 minutes)
2. **Phase 9: Site Lap** (foundational)
3. **Phase 2: Home Screen** (in parallel with Site Lap)
4. **Phase 10: Leaderboards** (in parallel)
5. **Phase 11: Run History** (in parallel)
6. **Phase 13: Profile** (in parallel)

## ✅ Verification Steps

Before starting any new phase, verify:

1. **Database Migrations:**
   ```sql
   -- Run in Supabase SQL Editor
   SELECT column_name FROM information_schema.columns 
   WHERE table_name = 'profiles' AND column_name IN ('current_status', 'current_event_id');
   -- Should return 2 rows
   
   SELECT table_name FROM information_schema.tables 
   WHERE table_name = 'layouts';
   -- Should return 1 row
   ```

2. **Backend Functions:**
   - All functions exist in `services/api.ts`
   - No TypeScript errors
   - Functions are exported

3. **Frontend Integration:**
   - Status screen calls `updateUserStatus()`
   - Scoring screen calls `submitBattleRun()` for battles
   - Layout storage syncs to cloud

## 🚀 Next Immediate Actions

1. **Run Database Migrations** ← DO THIS FIRST
2. **Start Phase 9: Site Lap** ← FOUNDATIONAL
3. **Complete Phase 1** (finish remaining items)
4. **Start Phase 2 or 10** (can work in parallel)








