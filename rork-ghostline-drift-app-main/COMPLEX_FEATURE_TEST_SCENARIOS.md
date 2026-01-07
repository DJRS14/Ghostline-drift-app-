# Complex Feature Test Scenarios - Ghostline Drift App

## Overview
This document provides detailed, step-by-step test scenarios for complex features that require multi-step workflows, specific conditions, or edge cases. Use this alongside `TESTING_CHECKLIST.md` for comprehensive testing.

**Last Updated:** 2024-01-XX  
**App Version:** 1.0.0

---

## Table of Contents
1. [GHOST Overlay Feature](#1-ghost-overlay-feature)
2. [Battle Mode Complete Flow](#2-battle-mode-complete-flow)
3. [Tandem Mode Complete Flow](#3-tandem-mode-complete-flow)
4. [Team Tandem Complete Flow](#4-team-tandem-complete-flow)
5. [Site Lap Layout Creation](#5-site-lap-layout-creation)
6. [Camera Recording with Overlays](#6-camera-recording-with-overlays)
7. [Multi-User Social Interactions](#7-multi-user-social-interactions)
8. [Leaderboard Ranking Scenarios](#8-leaderboard-ranking-scenarios)
9. [Auto-Start Mode with Layouts](#9-auto-start-mode-with-layouts)
10. [Error Recovery Scenarios](#10-error-recovery-scenarios)

---

## 1. GHOST Overlay Feature

### Scenario 1.1: Basic GHOST Overlay (Solo Runs)
**Objective:** Verify overlaying up to 3 solo runs on a current run

**Prerequisites:**
- At least 4 solo runs recorded with GPS data
- One run selected for detailed view

**Steps:**
1. Navigate to Run History
2. Select a run with GPS data
3. Tap to open Run Detail screen
4. Verify GPS track map displays
5. Tap "GHOST Overlay" toggle button
6. Verify selection modal opens
7. Verify available runs list displays (excluding current run)
8. Select first ghost run (checkbox)
9. Verify run is selected (checkmark appears)
10. Select second ghost run
11. Verify both selected
12. Select third ghost run
13. Verify all three selected
14. Attempt to select fourth run
15. Verify error message: "Limit Reached - You can select up to 3 runs"
16. Tap "Apply" or close modal
17. Verify GHOST overlay activates
18. Verify multi-color GPS tracks display:
    - Current run: Blue
    - Ghost 1: Green
    - Ghost 2: Yellow
    - Ghost 3: Red (if selected)
19. Verify track legend displays all runs
20. Verify IMU data for each ghost run displays
21. Start playback
22. Verify all tracks animate together
23. Verify IMU data syncs with playback position
24. Verify color coding matches legend

**Expected Results:**
- ✅ Up to 3 ghost runs can be selected
- ✅ Multi-color tracks display correctly
- ✅ Playback syncs across all runs
- ✅ IMU data displays for each run
- ✅ Legend shows correct colors

**Edge Cases:**
- [ ] Test with runs that have different durations
- [ ] Test with runs that have no GPS data (should be filtered out)
- [ ] Test with runs from different dates
- [ ] Test clearing all selections
- [ ] Test editing selection after applying

---

### Scenario 1.2: Team Tandem Multi-Color Overlay
**Objective:** Verify team tandem runs display all team member tracks

**Prerequisites:**
- Completed team tandem session with 3+ members
- All members completed their runs

**Steps:**
1. Navigate to Run History
2. Find a team tandem run
3. Open Run Detail screen
4. Verify team member runs automatically load
5. Verify GPS map displays:
   - Current user's track (Blue)
   - Team Member 1 track (Green)
   - Team Member 2 track (Yellow)
   - Team Member 3+ tracks (Red, Purple, Pink)
6. Verify track legend shows all team members
7. Verify each member's name displays
8. Start playback
9. Verify all tracks animate together
10. Verify IMU data for each member displays

**Expected Results:**
- ✅ All team member tracks display automatically
- ✅ Each track has unique color
- ✅ Legend shows all members
- ✅ Playback syncs correctly

**Edge Cases:**
- [ ] Test with team member who didn't complete run
- [ ] Test with 2-member team
- [ ] Test with 6-member team (maximum)
- [ ] Test with team member who has no GPS data

---

### Scenario 1.3: Battle/Tandem GHOST Overlay
**Objective:** Verify GHOST overlay works in battle/tandem comparison view

**Prerequisites:**
- Completed battle or tandem run
- Opponent's run data available

**Steps:**
1. Navigate to battle/tandem run detail
2. Verify comparison view displays
3. Verify "Your Run" vs "Opponent Run" toggle
4. Tap "GHOST Overlay" button
5. Select additional ghost runs
6. Verify overlay displays:
   - Your run track
   - Opponent run track
   - Ghost run tracks (if selected)
7. Verify all tracks are distinguishable
8. Verify comparison data displays correctly

**Expected Results:**
- ✅ GHOST overlay works in comparison view
- ✅ All tracks visible and distinguishable
- ✅ Comparison data accurate

---

## 2. Battle Mode Complete Flow

### Scenario 2.1: Create and Complete Battle Challenge
**Objective:** Test complete battle workflow from creation to results

**Prerequisites:**
- Two test accounts (User A and User B)
- At least one saved layout
- Both users are friends

**Steps (User A - Challenger):**
1. Navigate to Battles screen
2. Tap "Create Battle"
3. Verify layout selection modal opens
4. Search for layout or select from list
5. Select a layout
6. Verify layout selected
7. Tap "Find Opponent"
8. Search for User B
9. Verify User B appears in results
10. Verify win rate displays
11. Select User B
12. Tap "Create Battle"
13. Verify battle created
14. Verify battle appears in "Pending" section
15. Verify notification sent to User B

**Steps (User B - Opponent):**
16. Navigate to Battles screen
17. Verify pending battle appears
18. Verify notification badge shows count
19. Tap on pending battle
20. Verify battle details display:
    - Challenger name
    - Layout name
    - Win rate
    - Expiration time
21. Tap "Accept Battle"
22. Verify battle moves to "Active" section
23. Navigate to Drift Scoring
24. Verify "BATTLE AUTO DETECT" mode indicator
25. Verify layout auto-selected
26. Calibrate device
27. Start recording
28. Complete drift run
29. Stop recording
30. Verify run saved
31. Verify battle results calculated

**Steps (User A - Challenger):**
32. Navigate to Battles screen
33. Verify battle results available
34. Verify results modal displays:
    - Win/Loss/Tie status
    - Opponent name
    - Date
    - Scores
35. Test "Challenge Again" button
36. Test "Export" button
37. Test "Close" button
38. Verify results marked as viewed

**Expected Results:**
- ✅ Battle created successfully
- ✅ Opponent receives notification
- ✅ Battle accepted
- ✅ Auto-start mode works
- ✅ Results calculated correctly
- ✅ Results modal displays properly

**Edge Cases:**
- [ ] Test battle expiration (24 hours)
- [ ] Test denying battle
- [ ] Test battle with no layout selected
- [ ] Test battle with non-friend user
- [ ] Test tie scenario
- [ ] Test battle with incomplete run

---

### Scenario 2.2: Battle Win Rate Tracking
**Objective:** Verify win rate calculation and display

**Prerequisites:**
- User with multiple completed battles
- Mix of wins, losses, and ties

**Steps:**
1. Navigate to Battles screen
2. View user's win rate display
3. Verify win rate calculation:
   - Win rate = (Wins / Total Battles) × 100
4. Create new battle
5. Verify opponent's win rate displays
6. Complete battle
7. Verify win rate updates
8. Check leaderboard
9. Verify win rate displays correctly

**Expected Results:**
- ✅ Win rate calculates correctly
- ✅ Updates after each battle
- ✅ Displays in search results
- ✅ Displays in leaderboard

---

## 3. Tandem Mode Complete Flow

### Scenario 3.1: Complete Tandem Challenge with Position Selection
**Objective:** Test tandem workflow with lead/chase position selection

**Prerequisites:**
- Two test accounts
- Saved layout
- Both users are friends

**Steps (User A - Challenger):**
1. Navigate to Tandems screen
2. Tap "Create Challenge"
3. Select layout
4. Search and select opponent (User B)
5. Create challenge
6. Verify challenge created
7. Verify challenge appears in "Pending"

**Steps (User B - Opponent):**
8. Navigate to Tandems screen
9. Verify pending challenge appears
10. Tap on challenge
11. Verify challenge details display
12. Tap "Accept Challenge"
13. Verify position selection modal opens
14. Verify options:
    - Lead position
    - Chase position
15. Select "Lead" position
16. Verify position selected
17. Verify "Head to Grid" modal opens
18. Verify instructions display
19. Tap "Check In at Grid"
20. Verify check-in confirmed
21. Verify navigation to Drift Scoring
22. Verify "TANDEM AUTO DETECT" mode
23. Verify position indicator displays
24. Calibrate device
25. Start recording
26. Complete tandem run
27. Stop recording
28. Verify run saved
29. Verify tandem results calculated

**Steps (User A - Challenger):**
30. Complete tandem run (opposite position)
31. Verify results modal displays
32. Verify detailed comparison:
    - Winner banner
    - Side-by-side scores
    - Score breakdown (Angle, Line, Style)
    - Run details for both users
33. Test "Challenge Again"
34. Test "Export"
35. Test "Close"

**Expected Results:**
- ✅ Position selection works
- ✅ Grid check-in works
- ✅ Auto-start mode activates
- ✅ Results calculated correctly
- ✅ Detailed comparison displays

**Edge Cases:**
- [ ] Test with "Chase" position
- [ ] Test tie scenario
- [ ] Test denying challenge
- [ ] Test challenge expiration
- [ ] Test incomplete run

---

### Scenario 3.2: Tandem Results Modal
**Objective:** Verify tandem results display and actions

**Prerequisites:**
- Completed tandem challenge

**Steps:**
1. Navigate to Tandems screen
2. Find completed tandem
3. Verify results available
4. Open tandem results
5. Verify winner banner displays:
    - "You Won" (green)
    - "You Lost" (red)
    - "Tie" (yellow)
6. Verify score comparison:
    - Your score
    - Opponent score
    - Score difference
7. Verify breakdown displays:
    - Angle score
    - Line score
    - Style score
8. Verify run details for both users
9. Tap "View Your Run"
10. Verify navigation to run detail
11. Tap "View Opponent Run"
12. Verify navigation to opponent run detail
13. Test "Challenge Again"
14. Verify new challenge created
15. Test "Export"
16. Verify share functionality
17. Test "Close"
18. Verify modal closes

**Expected Results:**
- ✅ Results display correctly
- ✅ Winner determined accurately
- ✅ Navigation works
- ✅ Actions function properly

---

## 4. Team Tandem Complete Flow

### Scenario 4.1: Create Team Session and Complete Run
**Objective:** Test complete team tandem workflow

**Prerequisites:**
- 3-4 test accounts
- All users are friends
- Saved layout

**Steps (Team Lead - User A):**
1. Navigate to Team Tandem screen
2. Tap "Create Team Session"
3. Enter team name (e.g., "Drift Squad")
4. Select layout
5. Tap "Invite Members"
6. Search and select 2-3 friends
7. Verify members added
8. Tap "Create Session"
9. Verify session created
10. Verify session ID generated
11. Share session ID with team members

**Steps (Team Member - User B):**
12. Navigate to Team Tandem screen
13. Tap "Join Team Session"
14. Enter session ID
15. Tap "Join"
16. Verify joined successfully
17. Verify team members list displays
18. Verify ready status for all members
19. Tap "Head to Grid"
20. Verify check-in modal
21. Tap "Check In at Grid"
22. Verify ready status updates
23. Wait for all members to be ready

**Steps (Team Lead - User A):**
24. Verify all members ready
25. Tap "Start Session"
26. Verify session starts
27. Navigate to Drift Scoring
28. Verify "TEAM TANDEM AUTO DETECT" mode
29. Verify layout auto-selected
30. Calibrate device
31. Start recording
32. Complete team run
33. Stop recording
34. Verify run saved

**Steps (All Team Members):**
35. Each member completes their run
36. Verify all runs submitted
37. Navigate to Team Results
38. Verify team score displays
39. Verify individual scores display
40. Verify multi-color GPS overlay:
    - Each member's track in different color
    - Legend shows all members
41. Verify sorted by score (highest first)
42. Test "Challenge Again"
43. Test "Export"
44. Test navigation to individual runs

**Expected Results:**
- ✅ Team session created
- ✅ Members can join
- ✅ Ready status works
- ✅ Session starts when all ready
- ✅ All runs submitted
- ✅ Team score calculated
- ✅ Multi-color overlay works

**Edge Cases:**
- [ ] Test with 2 members (minimum)
- [ ] Test with 6 members (maximum)
- [ ] Test member leaving session
- [ ] Test session expiration
- [ ] Test with member who doesn't complete run
- [ ] Test ready status updates

---

### Scenario 4.2: Team Tandem GPS Overlay
**Objective:** Verify multi-color GPS tracks for team members

**Prerequisites:**
- Completed team tandem session
- All members completed runs with GPS data

**Steps:**
1. Navigate to Team Results
2. Verify team score displays
3. Verify individual member scores
4. Tap on a member's run
5. Navigate to run detail
6. Verify GPS map displays
7. Verify all team member tracks display:
    - Member 1: Blue
    - Member 2: Green
    - Member 3: Yellow
    - Member 4: Red
    - Member 5: Purple
    - Member 6: Pink
8. Verify track legend shows all members
9. Verify each track is distinguishable
10. Start playback
11. Verify all tracks animate together
12. Verify tracks sync with playback

**Expected Results:**
- ✅ All member tracks display
- ✅ Unique colors for each member
- ✅ Legend accurate
- ✅ Playback syncs correctly

---

## 5. Site Lap Layout Creation

### Scenario 5.1: Complete Layout Creation Workflow
**Objective:** Test creating a layout from GPS recording to saving

**Prerequisites:**
- Device with GPS enabled
- Location permissions granted

**Steps:**
1. Navigate to Site Lap screen
2. Verify calibration required (if not calibrated)
3. Calibrate device
4. Verify calibration complete
5. Tap "Start Recording from Grid Box"
6. Verify recording starts
7. Drive course without angle (ideal line)
8. Verify GPS points collected
9. Verify GPS track displays on map
10. Stop recording
11. Verify recording stops
12. Verify GPS track map displays
13. Verify interactive map works
14. Tap on map
15. Verify zone selection required message
16. Select "Grid Box" zone type
17. Tap on map at grid location
18. Verify grid box marked
19. Select "Start Line" zone type
20. Tap on map at start location
21. Verify start line marked
22. Select "Finish Line" zone type
23. Tap on map at finish location
24. Verify finish line marked
25. Select "Inner Clip" zone type
26. Tap on map at inner clip points
27. Verify inner clips marked
28. Select "Outer Clip" zone type
29. Tap on map at outer clip points
30. Verify outer clips marked
31. Select "Decel Zone" zone type
32. Tap on map at decel zone
33. Verify decel zone marked
34. Verify zone list displays all zones
35. Tap "Save Layout"
36. Enter layout name
37. Verify validation
38. Tap "Save"
39. Verify layout saved
40. Verify success message
41. Verify layout appears in layout list
42. Test "Like" button
43. Verify like count updates

**Expected Results:**
- ✅ GPS recording works
- ✅ Interactive map works
- ✅ Zone marking works
- ✅ Layout saves successfully
- ✅ Layout appears in list

**Edge Cases:**
- [ ] Test without start/finish lines (should error)
- [ ] Test with duplicate zones
- [ ] Test with invalid layout name
- [ ] Test saving without zones
- [ ] Test with poor GPS signal

---

### Scenario 5.2: Layout Search and Selection
**Objective:** Verify layout search and selection for battles/tandems

**Prerequisites:**
- Multiple saved layouts
- Layouts with different names

**Steps:**
1. Navigate to Drift Scoring
2. Select Battle or Tandem mode
3. Tap "Select Layout"
4. Verify layout search modal opens
5. Verify all layouts display
6. Enter search query
7. Verify filtered results
8. Verify layouts sorted by likes (if applicable)
9. Select a layout
10. Verify layout selected
11. Verify auto-start mode enabled
12. Verify layout name displays
13. Create battle/tandem
14. Verify layout saved with challenge

**Expected Results:**
- ✅ Search works correctly
- ✅ Layouts filter properly
- ✅ Selection works
- ✅ Auto-start enables

---

## 6. Camera Recording with Overlays

### Scenario 6.1: Complete Camera Recording Workflow
**Objective:** Test camera recording with telemetry overlays

**Prerequisites:**
- Camera permissions granted
- Location permissions granted
- Device calibrated

**Steps:**
1. Navigate to Camera screen
2. Verify camera initializes
3. Verify loading indicator during initialization
4. Verify camera ready
5. Calibrate device (if needed)
6. Verify calibration complete
7. Tap record button
8. Verify recording starts
9. Verify GPS data in overlay (top left)
10. Verify telemetry data displays:
    - Speed
    - Angle
    - G-force
    - Duration
11. Drive and perform drifts
12. Verify data updates in real-time
13. Stop recording
14. Verify recording stops
15. Verify replay screen displays
16. Verify video playback
17. Verify GPS track map
18. Verify overlay options dropdown
19. Toggle overlay options:
    - GPS map
    - Speed
    - Angle
    - Duration
    - G-force
    - GHOSTLINE CLUB Stamp
20. Verify overlays display on video
21. Test play/pause
22. Test slider controls
23. Verify telemetry syncs with video position
24. Tap export button
25. Verify export options
26. Verify quality restrictions:
    - Free users: 720p with stamp
    - Pro users: 1080p
27. Test share functionality

**Expected Results:**
- ✅ Camera records successfully
- ✅ Overlays display correctly
- ✅ Playback works
- ✅ Export works with restrictions

**Edge Cases:**
- [ ] Test with camera permission denied
- [ ] Test with poor lighting
- [ ] Test with long recording (>5 minutes)
- [ ] Test export with no video
- [ ] Test with GPS disabled

---

### Scenario 6.2: GHOSTLINE Stamp Overlay
**Objective:** Verify stamp overlay for free users

**Prerequisites:**
- Free user account (no subscription)
- Camera recording completed

**Steps:**
1. Complete camera recording
2. Navigate to replay screen
3. Open overlay options
4. Enable "GHOSTLINE CLUB Stamp"
5. Verify stamp displays on video
6. Verify stamp position (bottom right)
7. Verify stamp styling:
    - Border
    - Shadow
    - "CLUB" subtext
8. Test export
9. Verify exported video includes stamp
10. Verify 720p quality restriction

**Expected Results:**
- ✅ Stamp displays correctly
- ✅ Included in export
- ✅ Quality restricted for free users

---

## 7. Multi-User Social Interactions

### Scenario 7.1: Friend Request Flow
**Objective:** Test complete friend request workflow

**Prerequisites:**
- Two test accounts (User A and User B)
- Users are not friends

**Steps (User A):**
1. Navigate to Friends screen
2. Tap search button
3. Search for User B
4. Verify User B appears in results
5. Verify profile picture displays
6. Verify car model displays
7. Tap "Add Friend"
8. Verify friend request sent
9. Verify toast notification
10. Verify request appears in sent requests

**Steps (User B):**
11. Navigate to Friends screen
12. Verify notification badge on "Requests" button
13. Tap "Requests" button
14. Verify User A's request displays
15. Verify profile picture
16. Verify username
17. Tap "Accept" (green checkmark)
18. Verify friend added
19. Verify toast notification
20. Verify User A appears in friends list

**Steps (User A):**
21. Verify User B appears in friends list
22. Verify friend status updated

**Expected Results:**
- ✅ Request sent successfully
- ✅ Notification received
- ✅ Request accepted
- ✅ Friend added to both lists

**Edge Cases:**
- [ ] Test denying request
- [ ] Test duplicate request
- [ ] Test requesting already-friend user
- [ ] Test with user who doesn't exist

---

### Scenario 7.2: Profile Access Restriction
**Objective:** Verify profile access is restricted to friends only

**Prerequisites:**
- Two test accounts
- Users are not friends

**Steps:**
1. User A searches for User B
2. User A finds User B in search
3. User A attempts to view User B's profile
4. Verify access denied message
5. Verify "Add them as a friend first" message
6. User A sends friend request
7. User B accepts request
8. User A attempts to view User B's profile again
9. Verify profile opens
10. Verify car build information displays
11. Verify favorite/unfavorite works
12. Verify remove friend works

**Expected Results:**
- ✅ Non-friends cannot view profile
- ✅ Friends can view profile
- ✅ Car build information displays

---

## 8. Leaderboard Ranking Scenarios

### Scenario 8.1: Auto-Scroll to User Rank
**Objective:** Verify auto-scroll functionality

**Prerequisites:**
- User with leaderboard rank
- Multiple users on leaderboard

**Steps:**
1. Navigate to Leaderboards
2. Select Global leaderboard
3. Verify leaderboard loads
4. Verify auto-scroll activates
5. Verify user's rank highlighted
6. Verify scrolls to user's position
7. Test with different leaderboard types:
    - Battle
    - Tandem
    - Team Tandem
8. Verify auto-scroll works for each

**Expected Results:**
- ✅ Auto-scrolls to user rank
- ✅ User highlighted
- ✅ Works for all leaderboard types

**Edge Cases:**
- [ ] Test with unranked user
- [ ] Test with user at rank 1
- [ ] Test with user at bottom of list

---

### Scenario 8.2: Friends/All Filter
**Objective:** Verify filter functionality on leaderboards

**Prerequisites:**
- User with friends
- Friends on leaderboard

**Steps:**
1. Navigate to Leaderboards
2. Select Global leaderboard
3. Verify "All" filter selected by default
4. Verify all users display
5. Tap "Friends" filter
6. Verify only friends display
7. Verify user's own rank included
8. Verify friend ranks display
9. Tap "All" filter
10. Verify all users display again
11. Test with each leaderboard type

**Expected Results:**
- ✅ Filter works correctly
- ✅ Friends list accurate
- ✅ All list shows everyone

---

## 9. Auto-Start Mode with Layouts

### Scenario 9.1: Auto-Start with GPS Zone Detection
**Objective:** Verify auto-start mode activates when entering start zone

**Prerequisites:**
- Saved layout with start zone defined
- GPS enabled
- Location permissions granted

**Steps:**
1. Navigate to Drift Scoring
2. Select Solo mode
3. Select a layout with defined start zone
4. Verify auto-start mode enabled
5. Verify "AUTO START" indicator
6. Calibrate device
7. Start recording (manual start for testing)
8. Drive toward start zone
9. Verify GPS tracking active
10. Enter start zone
11. Verify recording auto-starts (if implemented)
12. Complete run
13. Exit finish zone
14. Verify recording auto-stops (if implemented)
15. Verify run saved with layout data

**Expected Results:**
- ✅ Auto-start mode enables with layout
- ✅ GPS zone detection works
- ✅ Recording starts/stops automatically

**Edge Cases:**
- [ ] Test without entering start zone
- [ ] Test with multiple start zone entries
- [ ] Test with GPS signal loss
- [ ] Test with layout that has no zones

---

## 10. Error Recovery Scenarios

### Scenario 10.1: Network Error Recovery
**Objective:** Verify app handles network errors gracefully

**Steps:**
1. Start app with network connected
2. Navigate to any screen requiring API calls
3. Disable network (airplane mode)
4. Verify offline banner displays
5. Attempt to load data
6. Verify error message displays
7. Verify retry button available
8. Re-enable network
9. Tap retry button
10. Verify data loads successfully
11. Verify offline banner disappears

**Expected Results:**
- ✅ Offline detection works
- ✅ Error messages display
- ✅ Retry functionality works
- ✅ Data loads after reconnection

---

### Scenario 10.2: GPS Signal Loss During Recording
**Objective:** Verify app handles GPS signal loss

**Prerequisites:**
- Recording in progress

**Steps:**
1. Start drift recording
2. Verify GPS data collecting
3. Disable GPS (or enter area with no signal)
4. Verify app continues recording
5. Verify telemetry data continues
6. Verify appropriate message (if any)
7. Re-enable GPS
8. Verify GPS data resumes
9. Complete recording
10. Verify run saved with available GPS data

**Expected Results:**
- ✅ Recording continues without GPS
- ✅ Telemetry continues
- ✅ Run saves with available data

---

### Scenario 10.3: Camera Failure During Recording
**Objective:** Verify app handles camera failures

**Steps:**
1. Start camera recording
2. Verify recording in progress
3. Simulate camera failure (close camera app, etc.)
4. Verify app detects failure
5. Verify error message displays
6. Verify telemetry continues
7. Verify option to continue without video
8. Complete recording
9. Verify run saved without video
10. Verify appropriate message in run detail

**Expected Results:**
- ✅ Camera failure detected
- ✅ App continues with telemetry
- ✅ Run saves without video
- ✅ User informed appropriately

---

## Test Execution Notes

### Testing Tips
1. **Use Multiple Devices:** Test on both iOS and Android
2. **Test with Real GPS:** Use actual device movement, not simulators
3. **Test Network Conditions:** Test with good, poor, and no network
4. **Test Edge Cases:** Always test boundary conditions
5. **Document Issues:** Use the issue tracking tables in TESTING_CHECKLIST.md

### Common Issues to Watch For
- GPS tracks not displaying correctly
- Overlay colors not matching legend
- Playback not syncing across runs
- Auto-start not activating
- Network errors not handled gracefully
- Permissions not requested properly
- Data not saving correctly

### Success Criteria
- All scenarios complete without crashes
- All expected results achieved
- Edge cases handled gracefully
- Error messages are user-friendly
- Performance is acceptable

---

**End of Complex Feature Test Scenarios**

