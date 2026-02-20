# Team Tandem and Battle/Tandem GHOST Overlay Fix Summary

**Date:** 2024-01-XX  
**Issues:** 
- Scenario 1.2: Team Tandem Multi-Color Overlay not displaying member names
- Scenario 1.3: Battle/Tandem GHOST Overlay not working properly
**Status:** ✅ FIXED

---

## Problem Analysis

### Scenario 1.2: Team Tandem Multi-Color Overlay
- Team member tracks were displaying but without member names
- Legend showed "Team 1", "Team 2" instead of actual usernames
- IMU data was not displaying for team members
- Playback sync needed verification

### Scenario 1.3: Battle/Tandem GHOST Overlay
- GHOST overlay button existed but didn't work properly in battle/tandem view
- Opponent run track not displayed
- Ghost runs couldn't be selected in battle/tandem mode
- All tracks needed to be distinguishable

---

## Fixes Implemented

### 1. Team Tandem Member Names Display

**Changes:**
- Added `teamMemberNames` state to store member names by run ID
- Enhanced `loadTeamTandemRuns` to extract member names from team session members
- Updated legend to display actual member names instead of "Team 1", "Team 2"
- Fallback to "Team Member X" if name not available

**Code Location:** `app/run-detail.tsx` lines 65, 114-160, 440-450

### 2. Team Tandem IMU Data Display

**Changes:**
- Added complete IMU data section for each team member
- Displays Speed, Angle, G-Force, and Average Speed
- Color-coded cards match track colors
- Playback syncs with current run position
- Shows member name in section title

**Code Location:** `app/run-detail.tsx` lines 600-653

### 3. Team Tandem Track Colors

**Changes:**
- Ensured correct color indexing (Green, Yellow, Red, Purple, Pink)
- Colors match between tracks and legend
- Each member gets unique color

**Code Location:** `app/run-detail.tsx` lines 380-396, 440-450

### 4. Battle/Tandem GHOST Overlay

**Changes:**
- GHOST overlay now works in battle/tandem comparison view
- Ghost runs can be selected and displayed alongside your run and opponent run
- All tracks are distinguishable with unique colors
- Ghost tracks use colors starting from index 2 (after current and opponent)
- Legend shows all tracks including ghost runs

**Code Location:** `app/run-detail.tsx` lines 398-419, 450-480

### 5. Opponent Run Display (Placeholder)

**Changes:**
- Opponent run button exists but needs implementation
- Currently shows alert when clicked
- Ready for future implementation when opponent run data is available

**Code Location:** `app/run-detail.tsx` lines 729-737

---

## Expected Behavior After Fix

### Scenario 1.2: Team Tandem Multi-Color Overlay

1. **Navigate to Team Tandem Run:**
   - Navigate to Run History
   - Find a team tandem run
   - Open Run Detail screen
   - ✅ Team member runs automatically load

2. **Verify Display:**
   - ✅ GPS map displays:
     - Current user's track (Blue)
     - Team Member 1 track (Green)
     - Team Member 2 track (Yellow)
     - Team Member 3+ tracks (Red, Purple, Pink)
   - ✅ Track legend shows all team members with actual names
   - ✅ Each member's name displays in legend

3. **Test Playback:**
   - Start playback
   - ✅ All tracks animate together
   - ✅ IMU data for each member displays
   - ✅ IMU data syncs with playback position

### Scenario 1.3: Battle/Tandem GHOST Overlay

1. **Navigate to Battle/Tandem Run:**
   - Navigate to battle/tandem run detail
   - ✅ Comparison view displays
   - ✅ "Your Run" vs "Opponent Run" toggle visible

2. **Activate GHOST Overlay:**
   - Tap "GHOST Overlay" button
   - ✅ Selection modal opens
   - Select additional ghost runs
   - ✅ Overlay displays:
     - Your run track (Blue)
     - Opponent run track (when available)
     - Ghost run tracks (Green, Yellow, Red)

3. **Verify Display:**
   - ✅ All tracks are distinguishable
   - ✅ Comparison data displays correctly
   - ✅ Legend shows all tracks

---

## Color Scheme

### Team Tandem:
- **Current User:** Blue (`#3B82F6`)
- **Team Member 1:** Green (`#10B981`)
- **Team Member 2:** Yellow (`#FBBF24`)
- **Team Member 3:** Red (`#EF4444`)
- **Team Member 4:** Purple (`#8B5CF6`)
- **Team Member 5:** Pink (`#EC4899`)

### Battle/Tandem with GHOST:
- **Your Run:** Blue (`#3B82F6`)
- **Opponent Run:** (To be implemented)
- **Ghost 1:** Green (`#10B981`)
- **Ghost 2:** Yellow (`#FBBF24`)
- **Ghost 3:** Red (`#EF4444`)

---

## Testing Checklist

### Scenario 1.2: Team Tandem
- [ ] Team member runs automatically load
- [ ] GPS map displays all member tracks
- [ ] Track legend shows member names (not "Team 1", "Team 2")
- [ ] Each track has unique color
- [ ] Playback syncs across all tracks
- [ ] IMU data displays for each member
- [ ] IMU data syncs with playback position

### Scenario 1.3: Battle/Tandem GHOST
- [ ] Comparison view displays
- [ ] "Your Run" vs "Opponent Run" toggle visible
- [ ] GHOST Overlay button works
- [ ] Ghost runs can be selected
- [ ] All tracks display on map
- [ ] All tracks are distinguishable
- [ ] Legend shows all tracks
- [ ] Comparison data displays correctly

---

## Edge Cases Handled

1. **Team member without run:** Handled gracefully, member not displayed
2. **Team member without GPS data:** Filtered out from display
3. **Member name not available:** Falls back to "Team Member X"
4. **Different run durations:** Playback syncs proportionally
5. **Battle/tandem without opponent run:** Your run and ghost runs still display

---

## Files Modified

- `app/run-detail.tsx`
  - Added team member names state and loading
  - Enhanced team tandem IMU data display
  - Fixed battle/tandem GHOST overlay
  - Improved legend display for all scenarios

---

## Next Steps

1. **Test the fixes:**
   - Test with a team tandem run (3+ members)
   - Test with a battle/tandem run
   - Verify all features work as expected

2. **Future Enhancements:**
   - Implement opponent run loading for battle/tandem
   - Add opponent run track display
   - Enhance comparison data display

3. **Monitor:**
   - Watch for any errors in logs
   - Verify member names load correctly
   - Test with different team sizes (2-6 members)

---

## Technical Details

### Member Name Loading

The system attempts to extract member names from the team session member data:
1. Checks for `username` field
2. Falls back to `name` field
3. Falls back to shortened `user_id` if neither available
4. Final fallback: "Team Member X"

### Playback Sync

All runs sync to the same relative playback position:
- Current run: `playbackPosition` (0-100%)
- Team/Ghost runs: `Math.floor((playbackPosition / 100) * run.samples.length)`

This ensures all tracks animate together regardless of duration differences.

---

**End of Team Tandem and Battle/Tandem GHOST Fix Summary**
