# Phase 9 & 12 Implementation Plan

## ✅ Phase 9: Site Lap - COMPLETE (100%)

### Completed Items:
- ✅ Interactive map with MapView
- ✅ Map click handlers for zone selection
- ✅ Layout like button visible and functional
- ✅ Improved event handling and user feedback

**Status:** Ready to use, unblocks Phases 5-8

---

## 🔄 Phase 12: Camera Overlay - 60% → 100% Complete

### Current Status:

#### ✅ Already Implemented:
1. GPS data in top left corner during recording
2. Post-recording menu (watch replay, export, X)
3. Video playback with expo-av
4. Basic overlay options dropdown
5. GHOSTLINE CLUB Stamp overlay rendering
6. Overlay options UI (GPS Map, Speed, Angle, Duration, G-force, Stamp)
7. Overlay data display on video (Speed, Angle, Duration, G-force)
8. Play/pause controls
9. Video position slider

#### ⏳ Needs Completion:

1. **GPS Track Map Display After Recording**
   - Currently: Only shows when `overlayOptions.gpsMap` is enabled
   - Required: Should show by default after recording (or make it more prominent)
   - Location: Lines 1050-1113 in camera.tsx
   - Fix: Show GPS map by default when `gpsPoints.length > 0`, not just when option is enabled

2. **Export Quality Restrictions**
   - Currently: UI shows restrictions but doesn't actually process video
   - Required: Actual video processing to 720p for free users
   - Location: Lines 1328-1376 in camera.tsx
   - Note: True video processing requires `expo-video-editor` or similar. For now, we can:
     - Show clear UI restrictions
     - Add note that video processing will be added
     - OR implement basic quality restriction if possible

3. **Overlay Options Enhancement**
   - Currently: All options work but GPS map needs to be more visible
   - Required: Ensure all overlays render correctly on video
   - Status: Mostly complete, just needs GPS map visibility fix

---

## Implementation Steps:

### Step 1: Fix GPS Track Map Visibility (15 min)
- Make GPS map show by default after recording
- Add toggle to show/hide if needed
- Ensure map is visible when `gpsPoints.length > 0`

### Step 2: Enhance Export Quality UI (15 min)
- Improve export quality messaging
- Add clear restrictions note
- Document video processing limitation (future enhancement)

### Step 3: Verify All Overlay Options (15 min)
- Test all overlay options render correctly
- Ensure GPS map, Speed, Angle, Duration, G-force, Stamp all work
- Verify overlay data updates with video position

### Step 4: Final Testing (15 min)
- Test complete camera overlay flow
- Verify export restrictions are clear
- Ensure all overlays work together

**Total Time:** ~1 hour

---

## After Phase 12 Complete:

### Next: Phases 5-8 (Dependent on Site Lap)

1. **Phase 5: Drift Scoring Overhaul** (6-8 hours)
   - Layout dropdown integration
   - Auto-start mode
   - Layout search/create

2. **Phase 6: Battle Mode Overhaul** (8-10 hours)
   - Complete battle system with layouts
   - Challenge system
   - Results modal

3. **Phase 7: Tandem Mode** (6-8 hours)
   - Head-to-head tandem
   - Position assignment
   - Two-run system

4. **Phase 8: Team Tandem Mode** (8-10 hours)
   - Team selection
   - Multi-driver coordination
   - Team results

---

## Priority Order:

1. ✅ **Phase 9: Site Lap** - DONE
2. 🔄 **Phase 12: Camera Overlay** - IN PROGRESS (1 hour remaining)
3. ⏳ **Phase 5: Drift Scoring** - After Site Lap complete
4. ⏳ **Phase 6: Battle Mode** - After Phase 5
5. ⏳ **Phase 7: Tandem Mode** - After Phase 6
6. ⏳ **Phase 8: Team Tandem** - After Phase 7
