# Phase Start Plan - Next Steps

## ✅ Prerequisites Status

### Backend (COMPLETE)
- ✅ All API functions implemented
- ✅ Database migration SQL ready
- ⚠️ **ACTION NEEDED:** Run `DATABASE_MIGRATIONS.sql` in Supabase (5 min)

### Frontend (COMPLETE)
- ✅ Battle integration done
- ✅ Status integration done
- ✅ Layout storage with cloud sync
- ✅ Home screen rotating score
- ✅ Status feature in bottom bar

### Phase 1 Status
- ✅ Rotating best score - DONE
- ✅ Status feature - DONE
- ✅ Total runs from history - DONE
- ✅ 2x3 grid layout - DONE (verified in code)
- ✅ Profile card removed from grid - DONE
- ⚠️ "(Tabs)" text - Already set to `headerBackTitle: ''` in `_layout.tsx` (should be fixed)

## 🎯 Recommended Starting Order

### Immediate (Can Start Now)
1. **Phase 1 Completion** (5 min)
   - Verify "(Tabs)" text is gone (already configured)
   - Test 2x3 grid persistence

2. **Phase 9: Site Lap** (6-8 hours) - FOUNDATIONAL
   - Screen exists but needs completion
   - Required by Phases 5, 6, 7, 8

3. **Phase 2: Home Screen** (3-4 hours) - Can work in parallel
   - Replace Profile card with Friends card
   - Minor enhancements

4. **Phase 10: Leaderboards** (4-5 hours) - Can work in parallel
   - Add filters
   - Update displays
   - Auto-scroll to rank

### After Site Lap Complete
5. **Phase 5: Drift Scoring** (6-8 hours)
   - Now that layouts exist, can complete layout integration

6. **Phase 6: Battle Mode** (8-10 hours)
   - Complete battle system with layouts

7. **Phase 7-8: Tandem Modes** (14-18 hours)
   - Head-to-head and team tandem

## 📋 Starting with Phase 9: Site Lap

**Why First:**
- Foundational for layout system
- Needed by multiple other phases
- Screen already exists, needs completion

**What Needs to be Done:**
1. Complete GPS-only recording (no angle)
2. Map interface with interactive zone markers
3. Zone selection icons (Grid Box, Start Line, Finish Line, etc.)
4. Layout save with name and event sync
5. Layout like system integration
6. Search by likes functionality

**Current State:**
- Screen exists (`app/sitelap.tsx`)
- Basic recording structure in place
- GPS collection working
- Zone marking partially implemented
- Save functionality exists but needs event sync

## 🚀 Action Plan

### Step 1: Verify Prerequisites (5 min)
- [ ] Check if "(Tabs)" text still appears (should be fixed)
- [ ] Verify 2x3 grid persists (should work)
- [ ] Document any remaining Phase 1 items

### Step 2: Complete Site Lap (Phase 9) (6-8 hours)
- [ ] Ensure GPS-only recording (no angle/telemetry)
- [ ] Complete map interface with clickable zones
- [ ] Add all zone type icons
- [ ] Implement layout save with event sync
- [ ] Add layout like button
- [ ] Test layout creation and search

### Step 3: Parallel Development
- [ ] Phase 2: Home Screen (Friends card)
- [ ] Phase 10: Leaderboards (filters, displays)
- [ ] Phase 12: Camera Overlay (complete remaining items)

### Step 4: After Site Lap
- [ ] Phase 5: Complete Drift Scoring with layouts
- [ ] Phase 6: Complete Battle Mode with layouts
- [ ] Phase 7-8: Tandem Modes

## ⚠️ Important Notes

1. **Database Migrations:** Must be run before status/layout features work fully
2. **Site Lap is Critical:** Don't start Phases 5-8 until Site Lap is complete
3. **Parallel Work:** Phases 2, 10, 12 can be done in parallel with Site Lap
4. **Testing:** Test each phase before moving to dependent phases








