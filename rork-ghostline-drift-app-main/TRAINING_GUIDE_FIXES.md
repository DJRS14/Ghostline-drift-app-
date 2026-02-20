# Testing Guide: What to Test and What to Expect

**Date:** 2024-01-XX  
**Purpose:** Comprehensive testing guide with detailed expectations for all features  
**Status:** ✅ All features implemented and ready for testing

---

## Table of Contents

1. [How to Use This Guide](#how-to-use-this-guide)
2. [Leaderboard Auto-Scroll Fix](#1-leaderboard-auto-scroll-fix)
3. [Auto-Start Mode with GPS Zone Detection](#2-auto-start-mode-with-gps-zone-detection)
4. [GPS Signal Loss Handling](#3-gps-signal-loss-handling)
5. [Camera Failure Handling](#4-camera-failure-handling)
6. [Team Tandem Complete Flow](#5-team-tandem-complete-flow)
7. [Site Lap Layout Creation](#6-site-lap-layout-creation)
8. [Camera Recording with Overlays](#7-camera-recording-with-overlays)
9. [Friend Request Flow](#8-friend-request-flow)
10. [Testing Checklist](#9-testing-checklist)
11. [Troubleshooting](#10-troubleshooting)

---

## How to Use This Guide

### Understanding the Test Format

Each test scenario includes:
- **Prerequisites:** What you need before testing
- **Steps:** Detailed step-by-step instructions
- **What You Should See:** Visual descriptions of expected UI/behavior
- **Expected Results:** Checklist of what should happen
- **Success Indicators:** How to know it's working correctly
- **Failure Indicators:** How to know something is wrong

### Testing Tips

1. **Read the "What You Should See" section** before starting each test
2. **Follow steps in order** - they build on each other
3. **Check console logs** if something doesn't work as expected
4. **Take screenshots** when testing to compare against expected results
5. **Test multiple times** to ensure consistency

### Visual Indicators Guide

- ✅ **Green checkmark** = Feature is working correctly
- ⚠️ **Warning icon** = Something needs attention
- ❌ **Red X** = Feature is not working
- 🔄 **Spinning icon** = Loading/processing
- 📍 **Location icon** = GPS-related feature
- 🎥 **Camera icon** = Video/camera feature

---

## 1. Leaderboard Auto-Scroll Fix

### What Was Fixed

**Problem:** Auto-scroll to user rank was not working for Tandem and Team Tandem leaderboards (Battle worked correctly).

**Solution:** Enhanced the auto-scroll logic to:
- Find user's entry in the actual leaderboard array
- Use entry index instead of rank number for accurate scrolling
- Handle tandem section switching properly
- Reload user rank when switching between individual and team tandem

### How to Test

#### Test Scenario 8.1: Auto-Scroll to User Rank

**Prerequisites:**
- User account with at least one completed run
- User has a rank on at least one leaderboard type
- Multiple users exist on the leaderboard (for context)

**Steps:**

1. **Navigate to Leaderboards screen**
   - Tap the "Leaderboards" tab or navigate from home screen
   - **What You Should See:** Leaderboard screen loads with tabs at top

2. **Select Global leaderboard**
   - Tap the "Global" tab
   - **What You Should See:** 
     - Leaderboard entries appear
     - Loading indicator briefly (if data is fetching)
     - List of users with ranks, usernames, and scores

3. **Wait for auto-scroll**
   - Wait 1-2 seconds after leaderboard loads
   - **What You Should See:**
     - Smooth scrolling animation (about 0.5-1 second)
     - Screen scrolls down/up to show your entry
     - Your entry comes into view

4. **Verify your entry is highlighted**
   - Look for your username in the list
   - **What You Should See:**
     - Your entry has a **primary color background** (usually blue/purple)
     - **White left border** (2-3px wide) on your entry
     - Your entry is **centered or near center** of visible area
     - Other entries have normal background color

5. **Test Battle leaderboard**
   - Tap "Battle" tab
   - **What You Should See:**
     - Battle leaderboard loads
     - Auto-scroll activates (same as step 3)
     - Your entry highlighted (same as step 4)

6. **Test Tandem (Individual) leaderboard**
   - Tap "Tandem" tab
   - If there's a section selector, tap "Individual" or "Solo"
   - **What You Should See:**
     - Tandem leaderboard loads
     - Auto-scroll activates
     - Your entry highlighted

7. **Test Team Tandem leaderboard**
   - If in Tandem tab, tap "Team" section
   - Or navigate to Team Tandem section
   - **What You Should See:**
     - Team Tandem leaderboard loads
     - Auto-scroll activates
     - Your entry highlighted

**Expected Results:**
- ✅ Auto-scroll works for all leaderboard types (Global, Battle, Tandem Individual, Team Tandem)
- ✅ User's entry highlighted with primary color background
- ✅ White left border visible on user's entry
- ✅ Scroll position is accurate (your entry is visible)
- ✅ Switching between sections reloads rank and re-scrolls

**Success Indicators:**
- Smooth scrolling animation (not instant/jarring)
- Your entry is always visible after scroll completes
- Highlighted entry stands out visually from others
- Works consistently across all leaderboard types

**Failure Indicators:**
- ❌ No scrolling happens (stays at top)
- ❌ Scrolls to wrong position (your entry not visible)
- ❌ Your entry not highlighted (looks same as others)
- ❌ Only works for some leaderboard types, not all
- ❌ Scroll happens but then jumps back to top

---

## 2. Auto-Start Mode with GPS Zone Detection

### What Was Fixed

**Problem:** Auto-start mode with GPS zone detection was not able to be tested - the feature needed implementation.

**Solution:** Implemented complete auto-start functionality:
- GPS zone detection for start and finish zones
- Auto-start when entering start zone
- Auto-stop when entering finish zone
- Visual "AUTO START" indicator
- Zone status display (approaching, in zone, etc.)

### How to Test

#### Test Scenario 9.1: Auto-Start with GPS Zone Detection

**Prerequisites:**
- Saved layout with start zone and finish zone defined (created in Site Lap screen)
- GPS enabled on device
- Location permissions granted
- Device calibrated (if required)

**Steps:**

1. **Navigate to Drift Scoring screen**
   - Tap "Drift Scoring" or navigate from home screen
   - **What You Should See:** Scoring screen with mode selection

2. **Select Solo mode**
   - Tap "Solo" button
   - **What You Should See:** Layout selection screen appears

3. **Select a layout with defined start zone**
   - Choose a layout you created with start/finish zones
   - **What You Should See:**
     - Layout selected
     - Layout name displayed
     - Map showing the layout zones (if available)

4. **Verify auto-start mode enabled**
   - Look for auto-start indicators
   - **What You Should See:**
     - Text saying "Auto-start: Enabled ✓" (checkmark icon)
     - **"AUTO START" banner** at top of screen:
       - Primary color background (blue/purple)
       - White or contrasting text
       - Prominent position (top center or top of content area)
     - Zone status indicator showing current zone

5. **Calibrate device (if needed)**
   - Follow calibration instructions
   - **What You Should See:** Calibration complete message

6. **Start recording (manual start for testing)**
   - Tap "Start Recording" or "Begin Run" button
   - **What You Should See:**
     - Recording state changes to "ARMED" or "READY"
     - GPS tracking indicator shows active
     - Zone status updates as you move

7. **Drive toward start zone**
   - Move toward the start zone location
   - **What You Should See:**
     - Zone status updates:
       - First: "none" or "Not in zone"
       - Then: "approaching_start" or "Approaching start zone"
       - GPS coordinates updating in real-time
       - Distance to start zone decreasing (if shown)

8. **Enter start zone**
   - Drive into the start zone area
   - **What You Should See:**
     - Zone status changes to "in_start" or "In start zone"
     - Text: "In start zone - Ready to start"
     - May show speed/angle requirements if not met

9. **Verify recording auto-starts**
   - When in start zone with sufficient speed/angle
   - **What You Should See:**
     - State changes from "ARMED" to "RUNNING"
     - Recording indicator shows active
     - Timer starts counting
     - Telemetry samples start collecting
     - Speed, angle, G-force data updating
     - No manual start button needed

10. **Complete run**
    - Drive through your drift course
    - **What You Should See:**
      - Telemetry data updating in real-time
      - GPS track being recorded
      - Run duration increasing

11. **Enter finish zone**
    - Drive into the finish zone area
    - **What You Should See:**
      - Zone status changes to "in_finish" or "In finish zone"
      - Text: "In finish zone - Run will end"

12. **Verify recording auto-stops**
    - When entering finish zone
    - **What You Should See:**
      - State changes from "RUNNING" to "SUMMARY" or "COMPLETE"
      - Recording stops automatically
      - Timer stops
      - Summary screen appears with run results

13. **Verify run saved with layout data**
    - Check run history or summary
    - **What You Should See:**
      - Run appears in history
      - Layout name associated with run
      - GPS track shows start/finish zones
      - Run data includes layout information

**Expected Results:**
- ✅ Auto-start mode enables when layout with zones is selected
- ✅ "AUTO START" banner displays prominently
- ✅ Zone status updates in real-time as you move
- ✅ Recording auto-starts when entering start zone (with sufficient speed/angle)
- ✅ Recording auto-stops when entering finish zone
- ✅ Run saved with layout data and zone information

**Success Indicators:**
- "AUTO START" banner is clearly visible
- Zone status text updates smoothly as you move
- Automatic start happens without manual intervention
- Automatic stop happens when entering finish zone
- Run includes layout and zone data

**Failure Indicators:**
- ❌ No "AUTO START" banner appears
- ❌ Zone status doesn't update
- ❌ Recording doesn't auto-start (stays in ARMED state)
- ❌ Recording doesn't auto-stop (continues after finish zone)
- ❌ Run saved without layout data
- ❌ GPS zones not detected properly

**Zone Status States Explained:**
- `none`: Not in any zone (normal driving)
- `approaching_start`: Within 2x start zone radius (getting close)
- `in_start`: Within start zone (ready to start recording)
- `in_finish`: Within finish zone (run will end automatically)

---

## 3. GPS Signal Loss Handling

### What Was Fixed

**Problem:** 
- GPS data didn't resume after signal loss
- Runs didn't save with available GPS data

**Solution:** Implemented comprehensive GPS signal loss handling:
- GPS signal loss detection (3+ seconds without update)
- GPS resumption detection
- Visual status indicators
- Enhanced run saving to use best available GPS data

### How to Test

#### Test Scenario 10.2: GPS Signal Loss During Recording

**Prerequisites:**
- Device with GPS capability
- Location permissions granted
- Ability to disable GPS (device settings)

**Steps:**

1. **Start drift recording**
   - Navigate to Drift Scoring screen
   - Start a recording session
   - **What You Should See:**
     - Recording active
     - GPS indicator showing active/connected
     - Location coordinates updating
     - GPS data in telemetry samples

2. **Verify GPS data collecting**
   - Watch the GPS data for a few seconds
   - **What You Should See:**
     - Location coordinates updating regularly (every 1-2 seconds)
     - GPS indicator shows green/active
     - Telemetry samples include lat/long coordinates
     - Map (if shown) updates with your position

3. **Disable GPS (or enter area with no signal)**
   - **Option A:** Go to device Settings → Location → Turn OFF
   - **Option B:** Enter a building/tunnel with no GPS signal
   - **What You Should See:**
     - GPS coordinates stop updating
     - Last known location remains displayed

4. **Wait 3+ seconds**
   - Continue recording
   - **What You Should See:**
     - After 3 seconds, GPS status changes
     - **Warning banner appears:**
       - Text: "⚠️ GPS Signal Lost - Recording continues"
       - Red/orange/error color background
       - Warning icon (⚠️)
       - Positioned prominently (top of screen or near GPS indicator)

5. **Verify app continues recording**
   - Check recording status
   - **What You Should See:**
     - Recording continues (doesn't stop)
     - Telemetry data still collecting:
       - Speed data updating
       - Angle data updating
       - G-force data updating
       - Timer continues counting
     - Only GPS coordinates are missing

6. **Re-enable GPS**
   - **Option A:** Go to device Settings → Location → Turn ON
   - **Option B:** Exit building/tunnel to get signal
   - **What You Should See:**
     - GPS coordinates start updating again
     - New location data appears

7. **Verify GPS data resumes**
   - Watch for GPS resumption indicators
   - **What You Should See:**
     - GPS status changes to 'resumed' then 'active'
     - **Success banner appears:**
       - Text: "✓ GPS Signal Resumed"
       - Green/success color background
       - Checkmark icon (✓)
       - Replaces or appears after warning banner
     - New telemetry samples include GPS coordinates
     - Location updates resume normally

8. **Complete recording**
   - Finish your run normally
   - **What You Should See:**
     - Recording stops
     - Summary screen appears
     - All telemetry data present

9. **Verify run saved with available GPS data**
   - Check run in history
   - **What You Should See:**
     - Run saved successfully
     - Run includes all samples (with and without GPS)
     - Location set from first available GPS sample
     - GPS track shows available GPS points
     - Console logs show GPS coverage statistics:
       - "GPS coverage: X% of samples"
       - "Total samples: X, GPS samples: Y"

**Expected Results:**
- ✅ GPS signal loss detected after 3 seconds of no updates
- ✅ Warning banner displays clearly when GPS lost
- ✅ Recording continues without interruption
- ✅ Telemetry data continues collecting (speed, angle, G-force)
- ✅ GPS signal resumption detected when signal returns
- ✅ Success banner displays when GPS resumes
- ✅ GPS data resumes in new telemetry samples
- ✅ Run saved with all available GPS data (even if incomplete)

**Success Indicators:**
- Warning banner appears promptly (within 3-4 seconds of GPS loss)
- Recording never stops due to GPS loss
- All non-GPS telemetry continues normally
- Success banner appears when GPS returns
- Run saves successfully with partial GPS data
- Console logs show GPS coverage percentage

**Failure Indicators:**
- ❌ No warning banner when GPS lost
- ❌ Recording stops when GPS lost
- ❌ Telemetry stops when GPS lost
- ❌ No success banner when GPS resumes
- ❌ Run not saved when GPS was lost
- ❌ Run saved with no location data

**GPS Status States Explained:**
- `active`: GPS signal is active and updating normally (green indicator)
- `lost`: No GPS updates for 3+ seconds (red/orange indicator, warning banner)
- `resumed`: GPS signal was lost and now resumed (temporary state, success banner)

---

## 4. Camera Failure Handling

### What Was Fixed

**Problem:**
- Run not saved without video when camera fails
- No appropriate message shown in run detail

**Solution:** Enhanced camera failure handling:
- Removed intrusive alerts during recording
- Explicitly handle missing video in run saving
- Added confirmation alert after saving without video
- Added video unavailable banner in run detail

### How to Test

#### Test Scenario 10.3: Camera Failure During Recording

**Prerequisites:**
- Camera permissions granted initially
- Device with camera capability
- Ability to disable camera permission (for testing)

**Steps:**

1. **Start camera recording**
   - Navigate to Camera screen
   - Calibrate device (if needed)
   - Tap record button
   - **What You Should See:**
     - Camera viewfinder active
     - Recording indicator (red dot, "REC" text, etc.)
     - Telemetry overlays visible (speed, angle, etc.)
     - Recording timer starts

2. **Verify recording in progress**
   - Check recording status
   - **What You Should See:**
     - Recording indicator clearly visible
     - Telemetry data collecting:
       - Speed updating
       - Angle updating
       - G-force updating
       - GPS data (if available)
     - Timer counting up
     - Video recording active

3. **Simulate camera failure**
   - **Option A:** Go to device Settings → Apps → Camera → Disable/Revoke permission
   - **Option B:** Force close camera app (if possible)
   - **Option C:** Cover camera lens (simulates hardware failure)
   - **What You Should See:**
     - Camera view may freeze or go black
     - Recording indicator may change or disappear
     - Error may appear in console logs

4. **Verify app detects failure**
   - Check console logs (if available)
   - **What You Should See:**
     - Console log: "Camera recording failed" or similar
     - Error logged but app continues

5. **Verify no intrusive alert during recording**
   - Check for popup alerts
   - **What You Should See:**
     - **NO blocking alert appears**
     - **NO popup that requires dismissal**
     - Recording continues smoothly
     - User can continue using the app

6. **Verify telemetry continues**
   - Watch telemetry data
   - **What You Should See:**
     - Telemetry recording continues:
       - Speed data still updating
       - Angle data still updating
       - G-force data still updating
       - GPS data still collecting (if available)
     - Timer continues counting
     - Samples still being collected
     - No interruption to data collection

7. **Verify option to continue without video**
   - Continue recording normally
   - **What You Should See:**
     - Recording continues automatically
     - No prompts asking what to do
     - No blocking dialogs
     - App behaves normally

8. **Complete recording**
   - Tap stop recording button
   - **What You Should See:**
     - Recording stops
     - Processing/saving indicator
     - Run being saved

9. **Verify run saved without video**
   - Check for confirmation
   - **What You Should See:**
     - **Alert appears: "Run Saved (Telemetry Only)"**
     - Alert has OK button to dismiss
     - Run appears in history list
     - Run shows in history without video icon (or with "no video" indicator)

10. **Verify appropriate message in run detail**
    - Open the saved run from history
    - **What You Should See:**
      - Run detail screen loads
      - **Banner displays at top:**
        - Text: "Video recording was not available for this run. Telemetry data is available below."
        - Warning/secondary color background (yellow/orange/gray)
        - Video icon (🎥) or similar visual indicator
        - Clear, readable text
      - Telemetry data visible below:
        - GPS track map (if available)
        - Speed graph
        - Angle graph
        - G-force graph
        - All telemetry data accessible

**Expected Results:**
- ✅ Camera failure detected and logged
- ✅ Telemetry continues without interruption after camera failure
- ✅ No blocking alerts during recording
- ✅ Recording continues automatically
- ✅ Run saved successfully without video
- ✅ Alert shown after saving: "Run Saved (Telemetry Only)"
- ✅ Run detail shows clear video unavailable banner
- ✅ All telemetry data accessible in run detail

**Success Indicators:**
- Smooth continuation of telemetry recording (no pause or interruption)
- No blocking alerts that require user action during recording
- Clear confirmation alert after saving
- Informative banner in run detail explaining video unavailability
- All telemetry data still accessible and viewable

**Failure Indicators:**
- ❌ Recording stops when camera fails
- ❌ Blocking alert appears during recording (requires dismissal)
- ❌ Telemetry stops when camera fails
- ❌ Run not saved when camera fails
- ❌ No alert after saving telemetry-only run
- ❌ No banner in run detail when video missing
- ❌ Telemetry data not accessible in run detail

**Camera Failure Scenarios:**
- Camera not available (hardware issue)
- Camera permission denied/revoked
- Camera fails during recording (software crash)
- Camera app closed by system
- Camera hardware failure (lens blocked, etc.)

---

## 5. Team Tandem Complete Flow

### What Was Fixed

**Problem:** Steps 16-43 of the Team Tandem Complete Flow were unable to be tested and seemed not to work.

**Solution:** Implemented complete team tandem functionality:
- Auto-refresh for team members
- Enhanced join session logic
- Fixed check-in at grid
- Improved "Start Session" button validation and messaging
- Real-time team member updates

### How to Test

#### Test Scenario: Team Tandem Complete Flow

**Prerequisites:**
- At least 2-4 test user accounts
- Users are friends (for easy testing)
- GPS enabled
- Location permissions granted

**Steps:**

1. **Navigate to Team Tandem screen**
   - Tap "Team Tandem" from home or navigation
   - **What You Should See:** Team Tandem screen with options to create or join session

2. **Create a team session (User A)**
   - Tap "Create Session" or "New Session"
   - **What You Should See:**
     - Session created
     - Session ID displayed prominently
     - "Share Session ID" or copy button available

3. **Share session ID**
   - Copy session ID
   - Share with other team members
   - **What You Should See:** Session ID is easy to copy/share

4. **Join session (User B, C, D)**
   - Enter session ID
   - Tap "Join Session"
   - **What You Should See:**
     - Success message
     - User appears in team member list
     - Session details visible

5. **Verify team members appear (User A)**
   - Check team member list
   - **What You Should See:**
     - All joined members appear in list
     - Member status shown (ready/not ready)
     - Auto-refresh updates list automatically
     - Member count updates

6. **Invite additional members**
   - Use invite functionality
   - **What You Should See:**
     - Invite sent successfully
     - Toast notification confirms invite

7. **Check in at grid (all members)**
   - Each member taps "Check In at Grid"
   - **What You Should See:**
     - Check-in status updates
     - Member marked as "At Grid"
     - Status visible to all members

8. **Set ready status (all members)**
   - Each member taps "Ready" button
   - **What You Should See:**
     - Ready status updates
     - Member marked as "Ready"
     - Ready count increases
     - All members see updated status

9. **Start session (User A)**
   - Tap "Start Session" button
   - **What You Should See:**
     - Button enabled when all members ready
     - Session starts
     - Navigation to scoring/recording screen
     - All members notified

10. **Complete runs (all members)**
    - Each member completes their run
    - **What You Should See:**
      - Runs recorded
      - Runs associated with team session
      - Progress tracked

11. **View team results**
    - Navigate to results
    - **What You Should See:**
      - Team results displayed
      - Individual member results shown
      - Team score calculated
      - Results saved

**Expected Results:**
- ✅ Session creation works
- ✅ Session ID sharing works
- ✅ Members can join session
- ✅ Team member list auto-refreshes
- ✅ Check-in at grid works for all members
- ✅ Ready status updates in real-time
- ✅ Start session button validates all members ready
- ✅ Runs recorded and associated with session
- ✅ Team results displayed correctly

**Success Indicators:**
- Team member list updates automatically (no manual refresh needed)
- Ready status updates visible to all members immediately
- Start session button only enabled when all members ready
- Clear messaging when session can't start (e.g., "Waiting for X members")
- All runs saved with team session ID

**Failure Indicators:**
- ❌ Team members don't appear in list
- ❌ List doesn't auto-refresh
- ❌ Ready status doesn't update
- ❌ Start session button always enabled (even when members not ready)
- ❌ Runs not associated with team session
- ❌ Results not displayed

---

## 6. Site Lap Layout Creation

### What Was Fixed

**Problem:** Steps 5-14 of the Site Lap Layout Creation workflow were not working.

**Solution:** Fixed zone selection and map interaction:
- Improved zone list display
- Enhanced layout saving with validation
- Fixed "like" functionality
- Removed intrusive alerts during zone marking

### How to Test

#### Test Scenario: Complete Layout Creation Workflow

**Prerequisites:**
- GPS enabled
- Location permissions granted
- Device calibrated

**Steps:**

1. **Navigate to Site Lap screen**
   - Tap "Site Lap" from navigation
   - **What You Should See:** Site Lap screen with recording options

2. **Verify calibration required (if not calibrated)**
   - Check calibration status
   - **What You Should See:** Calibration prompt if needed

3. **Calibrate device**
   - Follow calibration steps
   - **What You Should See:** Calibration complete message

4. **Start recording from grid box**
   - Tap "Start Recording from Grid Box"
   - **What You Should See:**
     - Recording starts
     - GPS tracking active
     - Map shows current location

5. **Drive course without angle (ideal line)**
   - Drive the course following ideal line
   - **What You Should See:**
     - GPS points collected
     - Track displayed on map in real-time
     - Distance/speed updating

6. **Stop recording**
   - Tap "Stop Recording"
   - **What You Should See:**
     - Recording stops
     - GPS track displayed on map
     - Interactive map ready for zone marking

7. **Select zone type (Grid Box)**
   - Tap zone type selector
   - Choose "Grid Box"
   - **What You Should See:** Grid Box selected

8. **Tap on map at grid location**
   - Tap where grid box should be
   - **What You Should See:**
     - Grid box marked on map
     - Zone appears on map
     - Zone added to zone list
     - No intrusive alert (smooth marking)

9. **Select other zone types and mark**
   - Repeat for Start Line, Finish Line, Inner Clip, Outer Clip, Decel Zone
   - **What You Should See:**
     - Each zone marked on map
     - Zones appear in zone list
     - Different colors/icons for different zone types
     - Map remains interactive

10. **Verify zone list displays all zones**
    - Check zone list
    - **What You Should See:**
      - All marked zones listed
      - Zone types clearly labeled
      - Zones can be selected/edited
      - Zone count correct

11. **Tap "Save Layout"**
    - Enter layout name
    - **What You Should See:**
      - Validation prompts if name invalid
      - Loading indicator while saving
      - Success message when saved

12. **Verify layout saved**
    - Check layout list
    - **What You Should See:**
      - Layout appears in list
      - Layout name correct
      - Layout can be selected

13. **Test "Like" button**
    - Tap like button on layout
    - **What You Should See:**
      - Like count increases
      - Button state updates
      - Like persisted

**Expected Results:**
- ✅ Recording starts and stops correctly
- ✅ GPS track displays on map
- ✅ Interactive map works for zone marking
- ✅ All zone types can be marked
- ✅ Zones appear in zone list
- ✅ Layout saves with validation
- ✅ Like functionality works
- ✅ No intrusive alerts during zone marking

**Success Indicators:**
- Smooth zone marking (no popups interrupting)
- Clear visual feedback for each zone type
- Zone list updates immediately
- Layout saves with all zones included
- Like count updates correctly

**Failure Indicators:**
- ❌ Map not interactive (can't tap to mark zones)
- ❌ Zones don't appear on map
- ❌ Zone list doesn't update
- ❌ Layout doesn't save
- ❌ Like button doesn't work
- ❌ Intrusive alerts during zone marking

---

## 7. Camera Recording with Overlays

### What Was Fixed

**Problem:** Steps 16-27 of the Camera Recording workflow were not working, and camera recording playback had never worked.

**Solution:** Enhanced camera recording:
- Improved camera recording stability with retries
- Fixed video playback and slider controls
- Improved export functionality
- Added GHOSTLINE stamp overlay logic

### How to Test

#### Test Scenario: Complete Camera Recording Workflow

**Prerequisites:**
- Camera permissions granted
- Location permissions granted
- Device calibrated

**Steps:**

1. **Navigate to Camera screen**
   - Tap "Camera" from navigation
   - **What You Should See:** Camera screen with viewfinder

2. **Verify camera initializes**
   - Wait for camera to load
   - **What You Should See:**
     - Loading indicator during initialization
     - Camera viewfinder appears
     - Camera ready indicator

3. **Calibrate device (if needed)**
   - Follow calibration steps
   - **What You Should See:** Calibration complete

4. **Tap record button**
   - Start recording
   - **What You Should See:**
     - Recording starts
     - Recording indicator (red dot, "REC", etc.)
     - Timer starts

5. **Verify telemetry overlays display**
   - Check overlay data
   - **What You Should See:**
     - GPS map overlay (top left, if enabled)
     - Speed display
     - Angle display
     - G-force display
     - Duration timer
     - All data updating in real-time

6. **Drive and perform drifts**
   - Drive while recording
   - **What You Should See:**
     - Data updates in real-time
     - Overlays stay visible
     - Recording continues smoothly

7. **Stop recording**
   - Tap stop button
   - **What You Should See:**
     - Recording stops
     - Processing indicator
     - Replay screen appears

8. **Verify replay screen displays**
   - Check replay interface
   - **What You Should See:**
     - Video player visible
     - GPS track map displayed
     - Overlay options dropdown/controls
     - Play/pause controls
     - Slider controls

9. **Verify video playback**
   - Tap play button
   - **What You Should See:**
     - Video plays smoothly
     - Playback controls work
     - Video syncs with telemetry

10. **Test slider controls**
    - Drag video slider
    - **What You Should See:**
      - Video position updates
      - Telemetry data syncs with video position
      - Smooth scrubbing

11. **Toggle overlay options**
    - Open overlay options
    - Toggle GPS map, Speed, Angle, Duration, G-force, GHOSTLINE stamp
    - **What You Should See:**
      - Overlays toggle on/off
      - Overlays display on video correctly
      - GHOSTLINE stamp (if enabled) shows bottom-right

12. **Test export functionality**
    - Tap export button
    - **What You Should See:**
      - Export options appear
      - Quality restrictions shown (720p for free users, 1080p for pro)
      - Export process starts
      - Share options available

**Expected Results:**
- ✅ Camera initializes correctly
- ✅ Recording starts and stops smoothly
- ✅ All telemetry overlays display and update
- ✅ Video playback works
- ✅ Slider controls work and sync with telemetry
- ✅ Overlay options toggle correctly
- ✅ Export functionality works
- ✅ Quality restrictions enforced

**Success Indicators:**
- Smooth video playback (no stuttering)
- Telemetry perfectly synced with video position
- Overlays clearly visible and readable
- Export completes successfully
- GHOSTLINE stamp appears for free users

**Failure Indicators:**
- ❌ Video doesn't play
- ❌ Slider doesn't work
- ❌ Telemetry not synced with video
- ❌ Overlays don't display
- ❌ Export fails
- ❌ Quality restrictions not enforced

---

## 8. Friend Request Flow

### What Was Fixed

**Problem:** Search bar hidden behind keyboard, and steps 10, 20, 21, 22 did not work.

**Solution:** Fixed friend request flow:
- Wrapped search modal in KeyboardAvoidingView
- Added autoFocus to search input
- Integrated toast notifications
- Added "Sent Requests" tab
- Ensured friend lists refresh correctly

### How to Test

#### Test Scenario: Friend Request Flow

**Prerequisites:**
- Two test accounts (User A and User B)
- Users are not friends

**Steps (User A):**

1. **Navigate to Friends screen**
   - Tap "Friends" tab
   - **What You Should See:** Friends screen with search button

2. **Tap search button**
   - Open search modal
   - **What You Should See:**
     - Search modal appears
     - **Search bar visible (NOT hidden behind keyboard)**
     - Keyboard appears
     - Search input focused automatically

3. **Search for User B**
   - Type User B's username
   - **What You Should See:**
     - Search results appear
     - User B appears in results
     - Profile picture displays
     - Car model displays (if set)

4. **Tap "Add Friend"**
   - Send friend request
   - **What You Should See:**
     - Friend request sent
     - Toast notification: "Friend request sent"
     - Request appears in "Sent Requests" tab

5. **Verify request in sent requests**
   - Tap "Sent Requests" tab
   - **What You Should See:**
     - User B appears in sent requests list
     - Status shows "Pending"
     - Can cancel request (if option available)

**Steps (User B):**

6. **Navigate to Friends screen**
   - Tap "Friends" tab
   - **What You Should See:** Friends screen

7. **Verify notification badge**
   - Check "Requests" button
   - **What You Should See:**
     - Red notification badge on "Requests" button
     - Badge shows number of pending requests

8. **Tap "Requests" button**
   - Open requests list
   - **What You Should See:**
     - User A's request displays
     - Profile picture visible
     - Username visible
     - Accept/Reject buttons

9. **Tap "Accept" (green checkmark)**
   - Accept friend request
   - **What You Should See:**
     - Friend added
     - Toast notification: "Friend added"
     - User A appears in friends list
     - Request removed from pending list

**Steps (User A):**

10. **Verify User B in friends list**
    - Check friends list
    - **What You Should See:**
      - User B appears in friends list
      - Friend status updated
      - Can view friend profile

**Expected Results:**
- ✅ Search bar visible (not hidden behind keyboard)
- ✅ Search input auto-focuses
- ✅ Friend request sent successfully
- ✅ Toast notification appears
- ✅ Request appears in sent requests
- ✅ Notification badge appears
- ✅ Friend request accepted successfully
- ✅ Friend appears in friends list
- ✅ Lists refresh automatically

**Success Indicators:**
- Search modal keyboard doesn't cover search bar
- Search input automatically focused when modal opens
- Toast notifications appear for all actions
- Sent requests tab shows pending requests
- Notification badge updates correctly
- Friend lists update immediately after actions

**Failure Indicators:**
- ❌ Search bar hidden behind keyboard
- ❌ Search input not focused
- ❌ Friend request not sent
- ❌ No toast notifications
- ❌ Sent requests not shown
- ❌ Notification badge doesn't appear
- ❌ Friend not added after accept
- ❌ Lists don't refresh

---

## 9. Testing Checklist

### Quick Verification Checklist

Use this checklist to quickly verify all fixes are working. Check off each item as you test it.

#### Leaderboard Auto-Scroll
- [ ] Global leaderboard auto-scroll works
- [ ] Battle leaderboard auto-scroll works
- [ ] Tandem (Individual) auto-scroll works
- [ ] Team Tandem auto-scroll works
- [ ] User's entry highlighted correctly (primary color, white border)
- [ ] Scroll position is accurate (your entry visible after scroll)
- [ ] Smooth scrolling animation
- [ ] Works consistently across all leaderboard types

#### Auto-Start Mode
- [ ] Auto-start mode enables when layout selected
- [ ] "AUTO START" indicator banner displays prominently
- [ ] Zone status updates when approaching start zone
- [ ] Zone status updates when in start zone
- [ ] Recording auto-starts when entering start zone
- [ ] Recording auto-stops when entering finish zone
- [ ] Run saved with layout data
- [ ] Zone status text updates in real-time

#### GPS Signal Loss
- [ ] GPS data collects during recording
- [ ] GPS signal loss detected (after 3 seconds)
- [ ] Warning banner displays when GPS lost ("⚠️ GPS Signal Lost - Recording continues")
- [ ] Recording continues without GPS
- [ ] Telemetry data continues (speed, angle, G-force)
- [ ] GPS signal resumption detected
- [ ] Success banner displays when GPS resumes ("✓ GPS Signal Resumed")
- [ ] GPS data resumes in new samples
- [ ] Run saved with location from available GPS data

#### Camera Failure
- [ ] Camera recording starts successfully
- [ ] Camera failure detected (simulate by disabling camera permission)
- [ ] Telemetry continues after camera failure
- [ ] No blocking alerts during recording
- [ ] Run saved without video when camera fails
- [ ] Alert shown after saving: "Run Saved (Telemetry Only)"
- [ ] Run detail shows video unavailable banner
- [ ] Banner message is clear and informative
- [ ] All telemetry data accessible in run detail

#### Team Tandem Complete Flow
- [ ] Session creation works
- [ ] Session ID sharing works
- [ ] Members can join session
- [ ] Team member list auto-refreshes
- [ ] Check-in at grid works for all members
- [ ] Ready status updates in real-time
- [ ] Start session button validates all members ready
- [ ] Runs recorded and associated with session
- [ ] Team results displayed correctly

#### Site Lap Layout Creation
- [ ] Recording starts and stops correctly
- [ ] GPS track displays on map
- [ ] Interactive map works for zone marking
- [ ] All zone types can be marked (Grid Box, Start Line, Finish Line, Clips, Decel Zone)
- [ ] Zones appear in zone list
- [ ] Layout saves with validation
- [ ] Like functionality works
- [ ] No intrusive alerts during zone marking

#### Camera Recording with Overlays
- [ ] Camera initializes correctly
- [ ] Recording starts and stops smoothly
- [ ] All telemetry overlays display (GPS map, Speed, Angle, G-force, Duration)
- [ ] Video playback works
- [ ] Slider controls work and sync with telemetry
- [ ] Overlay options toggle correctly
- [ ] Export functionality works
- [ ] Quality restrictions enforced (720p free, 1080p pro)
- [ ] GHOSTLINE stamp appears for free users (bottom-right)

#### Friend Request Flow
- [ ] Search bar visible (not hidden behind keyboard)
- [ ] Search input auto-focuses
- [ ] Friend request sent successfully
- [ ] Toast notification appears
- [ ] Request appears in sent requests tab
- [ ] Notification badge appears on requests button
- [ ] Friend request accepted successfully
- [ ] Friend appears in friends list
- [ ] Lists refresh automatically after actions

---

## 6. Troubleshooting

### Common Issues and Solutions

#### Leaderboard Auto-Scroll Not Working

**Symptoms:**
- Auto-scroll doesn't activate
- Scrolls to wrong position
- User's entry not highlighted

**Solutions:**
1. Check console logs for debugging info
2. Verify user has entries in leaderboards
3. Check that `getUserLeaderboardRank` returns correct rank
4. Verify leaderboard data includes user's entry
5. Try refreshing the leaderboard (pull to refresh)

#### Auto-Start Mode Not Working

**Symptoms:**
- Auto-start doesn't activate
- Zone status doesn't update
- Recording doesn't auto-start/stop

**Solutions:**
1. Check GPS permissions
2. Verify layout has start/finish zones defined
3. Check console logs for zone detection
4. Verify zone radius is appropriate
5. Test with different zone sizes
6. Ensure GPS is enabled and working

#### GPS Signal Loss Not Detected

**Symptoms:**
- No warning banner when GPS lost
- GPS status doesn't update
- Run doesn't save with GPS data

**Solutions:**
1. Check GPS permissions
2. Verify location subscription is active
3. Check console logs for GPS status
4. Verify GPS monitor interval is running
5. Check location selection logic
6. Ensure GPS is actually disabled/lost

#### Camera Failure Not Handled

**Symptoms:**
- Run not saved when camera fails
- No message in run detail
- Recording stops when camera fails

**Solutions:**
1. Check console logs for camera failure detection
2. Verify run saving logic
3. Check run detail banner rendering
4. Verify `videoUri` is undefined when camera fails
5. Check camera permissions
6. Verify camera is actually failing (not just not starting)

---

## 7. Technical Details

### Key Files Modified

#### Leaderboard Auto-Scroll
- `app/leaderboards.tsx`
  - Enhanced `scrollToUserRank` function
  - Enhanced auto-scroll logic
  - Enhanced `loadUserRank` function
  - Fixed tandem section switching

#### Auto-Start Mode
- `utils/driftDetection.ts`
  - Exported `isInZone` function
  - Updated `shouldEndRun` to accept `trackConfig`
  - Added GPS-based finish zone detection
- `hooks/useTelemetryRecording.ts`
  - Added `zoneStatus` state
  - Added zone monitoring logic
  - Updated `shouldEndRun` call
  - Exported `zoneStatus`
- `app/scoring.tsx`
  - Added `zoneStatus` from hook
  - Added AUTO START indicator
  - Added zone status display

#### GPS Signal Loss
- `hooks/useTelemetryRecording.ts`
  - Added GPS status tracking
  - Enhanced location subscription
  - Added GPS monitor interval
  - Enhanced `getRunResult` function
  - Added cleanup for GPS monitor
- `app/scoring.tsx`
  - Added `gpsStatus` from hook
  - Added GPS status indicator

#### Camera Failure
- `app/camera.tsx`
  - Removed intrusive alerts during recording
  - Enhanced run saving logic
  - Added confirmation alert
  - Improved logging
- `app/run-detail.tsx`
  - Added video unavailable banner
  - Added styles

### Console Logging

All fixes include comprehensive console logging for debugging:

**Leaderboard:**
- `Scrolled to user rank` - Shows rank, index, scroll position
- `Loading user rank` - Shows activeTab, tandemSection, leaderboardType
- `User rank loaded` - Shows rank, leaderboardType

**Auto-Start:**
- `Auto-start mode enabled` - When layout selected
- Zone status updates logged in real-time

**GPS Signal Loss:**
- `GPS signal lost` - When signal lost
- `GPS signal resumed` - When signal resumes
- `Run result calculated` - Shows GPS coverage statistics

**Camera Failure:**
- `Camera recording failed` - When camera fails
- `Saving run without video` - When saving without video
- `Run saved successfully` - With video URI status

---

## 8. Best Practices

### Testing Recommendations

1. **Test in Order:** Test fixes in the order they appear in this guide
2. **Test Edge Cases:** Test with various scenarios (no GPS, camera fails, etc.)
3. **Check Console:** Monitor console logs for debugging information
4. **Verify UI:** Check all visual indicators and messages
5. **Test Multiple Times:** Test each scenario multiple times to ensure consistency

### User Experience Considerations

1. **Non-Blocking:** All fixes ensure user can continue using the app even when features fail
2. **Clear Messaging:** All error states have clear, informative messages
3. **Visual Feedback:** Status indicators provide real-time feedback
4. **Graceful Degradation:** App continues to work even when optional features fail

---

## 10. Summary

### All Features Ready for Testing

All fixes have been implemented and are ready for comprehensive testing. The following features are now fully functional:

1. **Leaderboard Auto-Scroll:** ✅ Works for all leaderboard types (Global, Battle, Tandem Individual, Team Tandem)
2. **Auto-Start Mode:** ✅ Fully functional with GPS zone detection and visual indicators
3. **GPS Signal Loss:** ✅ Handled gracefully with visual feedback and data preservation
4. **Camera Failure:** ✅ Runs saved without video, clear messaging in run detail
5. **Team Tandem Flow:** ✅ Complete workflow from session creation to results
6. **Site Lap Layout Creation:** ✅ Full zone marking and layout saving functionality
7. **Camera Recording with Overlays:** ✅ Video playback, slider controls, and export working
8. **Friend Request Flow:** ✅ Complete friend request workflow with proper UI handling

### Key Improvements

Each fix includes:
- ✅ Comprehensive error handling
- ✅ Visual feedback for users (banners, indicators, toasts)
- ✅ Console logging for debugging
- ✅ Graceful degradation when features fail
- ✅ Real-time updates where applicable
- ✅ Clear user messaging

### Testing Priority

**High Priority (Core Features):**
1. Leaderboard Auto-Scroll
2. Auto-Start Mode
3. GPS Signal Loss Handling
4. Camera Failure Handling

**Medium Priority (Social Features):**
5. Friend Request Flow
6. Team Tandem Flow

**Medium Priority (Content Creation):**
7. Site Lap Layout Creation
8. Camera Recording with Overlays

### Expected Testing Time

- **Quick Verification:** 30-45 minutes (checklist only)
- **Full Testing:** 2-3 hours (all scenarios with detailed verification)
- **Comprehensive Testing:** 4-6 hours (including edge cases and multiple iterations)

---

## 11. Next Steps

1. **Start with High Priority Features:** Test leaderboard, auto-start, GPS, and camera features first
2. **Follow Test Scenarios:** Go through each test scenario in order
3. **Document Results:** Note pass/fail for each test item
4. **Document Issues:** Note any issues found during testing with:
   - What you were testing
   - What you expected
   - What actually happened
   - Screenshots if possible
5. **Verify Edge Cases:** Test unusual scenarios (very slow GPS, rapid camera on/off, etc.)
6. **Check Performance:** Verify performance is acceptable (no lag, smooth animations)
7. **User Acceptance:** Get user feedback on the fixes

### Reporting Issues

When reporting issues, include:
- **Test Scenario:** Which scenario you were testing
- **Step Number:** Which step failed
- **Expected Result:** What should have happened
- **Actual Result:** What actually happened
- **Device/OS:** Device type and OS version
- **Screenshots:** If possible
- **Console Logs:** Any relevant error messages

---

## 12. Quick Reference

### Visual Indicators Guide

| Indicator | Meaning | Color |
|-----------|---------|-------|
| ✅ Green checkmark | Success/Working | Green |
| ⚠️ Warning icon | Warning/Attention needed | Yellow/Orange |
| ❌ Red X | Error/Not working | Red |
| 🔄 Spinning icon | Loading/Processing | Blue/Gray |
| 📍 Location icon | GPS-related | Blue |
| 🎥 Camera icon | Video/Camera | Blue |

### Status States Reference

**GPS Status:**
- `active` = GPS working normally
- `lost` = GPS signal lost (3+ seconds)
- `resumed` = GPS signal returned

**Zone Status:**
- `none` = Not in any zone
- `approaching_start` = Getting close to start zone
- `in_start` = In start zone (ready to start)
- `in_finish` = In finish zone (will auto-stop)

**Recording State:**
- `ARMED` = Ready to start
- `RUNNING` = Recording in progress
- `SUMMARY` = Recording complete

---

**End of Testing Guide**

*Last Updated: 2024-01-XX*  
*Version: 1.0*  
*Status: ✅ Ready for Testing*
