# Manual Testing Guide - Ghostline Drift App

## Overview
This guide provides step-by-step instructions for manually testing all features of the Ghostline Drift App.

---

## Prerequisites

### Setup
1. **Backend Configuration**
   - Ensure Supabase is configured with API keys
   - Run database migrations (`supabase_schema.sql`)
   - Verify RLS policies are set correctly

2. **Test Accounts**
   - Create at least 2-3 test accounts
   - Use `@yopmail.com` emails for easy testing
   - Password: `Test123!` (or your test password)

3. **Test Data**
   - Run `create_test_users.js` to create test users
   - Run `test_data_simple.sql` to populate test data
   - Verify test users exist in Supabase

4. **Device Setup**
   - iOS device or simulator
   - Android device or emulator
   - Enable location services
   - Grant camera permissions
   - Grant motion permissions (for sensors)

---

## Testing Checklist

### ✅ Authentication & User Management

#### Sign Up
- [ ] Navigate to login screen
- [ ] Tap "Sign Up"
- [ ] Enter valid email (e.g., `test1@yopmail.com`)
- [ ] Enter valid password (min 8 characters)
- [ ] Tap "Sign Up"
- [ ] Verify success message
- [ ] Verify navigation to home screen
- [ ] Verify profile is created in Supabase

**Error Cases:**
- [ ] Try invalid email format → Should show error
- [ ] Try short password → Should show error
- [ ] Try existing email → Should show error

#### Sign In
- [ ] Enter valid email and password
- [ ] Tap "Sign In"
- [ ] Verify navigation to home screen
- [ ] Verify user data loads correctly

**Error Cases:**
- [ ] Try wrong password → Should show error
- [ ] Try non-existent email → Should show error

#### Sign Out
- [ ] Navigate to profile screen
- [ ] Tap "Sign Out"
- [ ] Verify navigation to login screen
- [ ] Verify user data is cleared

#### Profile Management
- [ ] Navigate to profile screen
- [ ] Tap "Edit Username"
- [ ] Enter new username
- [ ] Save changes
- [ ] Verify username updates
- [ ] Upload profile picture
- [ ] Verify picture displays
- [ ] Edit car build information
- [ ] Verify changes save

#### Status Feature
- [ ] Navigate to Status tab (bottom bar)
- [ ] Verify slide-up modal appears
- [ ] Verify handle bar is visible
- [ ] Test status options:
  - [ ] Select "Idle" → Verify status updates, indicator dot appears gray
  - [ ] Select "Available" → Verify status updates, indicator dot appears green
  - [ ] Select "Drifting" → Verify status updates, indicator dot appears primary color
  - [ ] Select "Event Selection" → Verify event selection section appears
- [ ] When "Event Selection" is selected:
  - [ ] Verify event list appears
  - [ ] Select an event → Verify event saves
  - [ ] Verify status updates to "event_selection"
- [ ] Verify status indicator dot in tab bar icon updates with color
- [ ] Tap backdrop or X button → Verify modal closes
- [ ] Verify status persists after app restart

**Error Cases:**
- [ ] Test with network offline → Should show error message
- [ ] Test rapid status changes → Should handle gracefully

---

### ✅ Drift Scoring

#### Solo Mode
- [ ] Navigate to scoring screen
- [ ] Select "Solo" mode
- [ ] Verify calibration card is compact
- [ ] (Optional) Select layout from dropdown
- [ ] If layout selected:
  - [ ] Verify auto-start mode activates
  - [ ] Verify "Mode: SOLO AUTO DETECT" displays
  - [ ] Verify start button is hidden
- [ ] Calibrate sensors
- [ ] Start recording (manual or auto)
- [ ] Perform drift run
- [ ] Stop recording
- [ ] Verify post-recording menu appears with:
  - [ ] Header with "Run Complete" title
  - [ ] X button in header (top right)
  - [ ] Start New Run button
  - [ ] View Run button (navigates to run detail)
  - [ ] Export Run button
- [ ] Test "Start New Run" → Verify state resets, mode modal appears
- [ ] Test "View Run" → Verify navigates to run detail screen
- [ ] Test "Export Run" → Verify share sheet appears
- [ ] Test X button → Verify modal closes and navigates back
- [ ] Verify run saves
- [ ] Verify score calculates
- [ ] Verify run appears in history

#### Layout Selection
- [ ] Navigate to scoring screen
- [ ] Select any mode (Solo/Battle/Tandem)
- [ ] Verify layout dropdown appears in calibration card
- [ ] Tap layout dropdown
- [ ] Verify layout modal opens with:
  - [ ] Search field
  - [ ] "Create New Layout" button
  - [ ] List of available layouts
- [ ] Search for a layout → Verify search works
- [ ] Select a layout → Verify:
  - [ ] Layout is selected
  - [ ] Auto-start mode activates
  - [ ] Layout info displays (event name, auto-start status)
- [ ] Tap "Create New Layout" → Verify navigates to Site Lap
- [ ] Create a layout in Site Lap → Verify:
  - [ ] Layout saves under current event
  - [ ] Layout appears in scoring layout search

#### Battle Mode
- [ ] Navigate to battles screen
- [ ] Select layout
- [ ] Search for opponent
- [ ] Create battle challenge
- [ ] Verify challenge appears in battles list
- [ ] As opponent, accept challenge
- [ ] Navigate to scoring screen
- [ ] Verify battle mode is active
- [ ] Complete run
- [ ] Verify battle results display
- [ ] Verify win/loss tracking

#### Tandem Mode (Individual)
- [ ] Navigate to tandems screen
- [ ] Select layout
- [ ] Search for opponent
- [ ] Create tandem challenge
- [ ] Verify challenge appears
- [ ] As opponent, accept challenge
- [ ] Complete run
- [ ] Verify tandem results display
- [ ] Verify win rate updates

#### Team Tandem Mode
- [ ] Navigate to team tandem screen
- [ ] Create team (2-6 members)
- [ ] Select layout
- [ ] Add team members
- [ ] Verify team session creates
- [ ] As team member, join session
- [ ] Mark ready
- [ ] Start team run
- [ ] Complete run
- [ ] Verify team score calculates
- [ ] Verify team results display
- [ ] Verify multi-color GPS overlay works

---

### ✅ Site Lap

#### Create Layout
- [ ] Navigate to Site Lap screen
- [ ] Start GPS recording
- [ ] Drive/record GPS track
- [ ] Mark zones (Start, Finish, Clips, etc.)
- [ ] Verify zones display on map
- [ ] Enter layout name
- [ ] Save layout
- [ ] Verify layout saves
- [ ] Verify layout appears in search

#### Search Layouts
- [ ] Navigate to scoring/battles/tandems
- [ ] Open layout selection
- [ ] Search for layout
- [ ] Verify search works
- [ ] Select layout
- [ ] Verify layout is selected

#### Like Layout
- [ ] View saved layout
- [ ] Tap like button
- [ ] Verify like count increases
- [ ] Verify like persists

---

### ✅ Camera & Video

#### Recording
- [ ] Navigate to camera screen
- [ ] Verify camera initializes
- [ ] Wait for "Camera is ready" message
- [ ] Start recording
- [ ] Verify recording indicator shows
- [ ] Stop recording
- [ ] Verify video saves
- [ ] Verify video URI is captured

#### Playback
- [ ] After recording, view replay
- [ ] Verify video plays
- [ ] Verify GPS map displays
- [ ] Verify telemetry overlay works
- [ ] Verify playback controls work

#### GHOST Overlay
- [ ] Navigate to run detail
- [ ] Enable GHOST Overlay
- [ ] Select up to 3 ghost runs
- [ ] Verify GPS tracks overlay
- [ ] Verify different colors for each run
- [ ] Verify IMU data overlays

#### Export
- [ ] Export video
- [ ] Verify export quality restrictions (720p/1080p)
- [ ] Verify GHOSTLINE stamp appears
- [ ] Verify share functionality works

---

### ✅ Run History

#### View Runs
- [ ] Navigate to history screen
- [ ] Verify all runs display
- [ ] Verify run details are correct
- [ ] Verify run types are labeled correctly

#### Filter Runs
- [ ] Filter by Solo
- [ ] Filter by Battle
- [ ] Filter by Tandem
- [ ] Filter by Team Tandem
- [ ] Verify filters work correctly

#### Delete Run
- [ ] Long press on run
- [ ] Tap delete
- [ ] Confirm deletion
- [ ] Verify run is removed
- [ ] Verify run is deleted from cloud

#### View Run Detail
- [ ] Tap on run
- [ ] Verify run detail loads
- [ ] Verify all data displays
- [ ] Verify GPS map works
- [ ] Verify video playback works

---

### ✅ Friends System

#### Search Friends
- [ ] Navigate to friends screen
- [ ] Tap search icon
- [ ] Enter username
- [ ] Verify search results appear
- [ ] Verify user profiles display

#### Send Friend Request
- [ ] Search for user
- [ ] Tap "Add Friend"
- [ ] Verify request sends
- [ ] Verify notification appears

#### Accept/Deny Request
- [ ] View pending requests
- [ ] Accept request
- [ ] Verify friend is added
- [ ] Deny request
- [ ] Verify request is removed

#### View Friend Profile
- [ ] Tap on friend
- [ ] Verify profile loads
- [ ] Verify car build displays
- [ ] Favorite/unfavorite friend
- [ ] Verify favorite status persists

#### Filter Friends
- [ ] Filter by All
- [ ] Filter by Favorites
- [ ] Filter by At Event
- [ ] Verify filters work

---

### ✅ Battles

#### Create Battle
- [ ] Select layout
- [ ] Search for opponent
- [ ] Create battle challenge
- [ ] Verify challenge creates
- [ ] Verify opponent receives notification

#### Accept/Deny Battle
- [ ] View pending battles
- [ ] Accept battle
- [ ] Verify navigation to scoring
- [ ] Deny battle
- [ ] Verify battle is removed

#### Battle Results
- [ ] Complete battle run
- [ ] Verify results display
- [ ] Verify winner is determined
- [ ] Verify win rate updates
- [ ] Verify battle appears in history

---

### ✅ Tandems

#### Create Tandem Challenge
- [ ] Navigate to tandems screen
- [ ] Tap "Create Challenge"
- [ ] Select layout (required)
- [ ] Search for opponent by username
- [ ] Select opponent (must be a friend)
- [ ] Create challenge
- [ ] Verify challenge creates
- [ ] Verify 24-hour expiration
- [ ] Verify challenge appears in pending list

#### Accept Tandem Challenge
- [ ] View pending tandems
- [ ] Tap "Accept" on pending tandem
- [ ] Verify position selection modal appears
- [ ] Select "LEAD" position
- [ ] Verify grid check-in modal appears
- [ ] Verify position is displayed (LEAD)
- [ ] Verify instructions are position-specific
- [ ] Tap "Check In to Grid"
- [ ] Verify calibration message appears
- [ ] Tap "Start Run"
- [ ] Verify navigation to scoring screen with tandemId and position
- [ ] Verify "TANDEM AUTO DETECT" mode displays

#### Position Selection
- [ ] Accept tandem challenge
- [ ] Verify position modal shows Lead and Chase options
- [ ] Select "LEAD" → Verify grid check-in appears
- [ ] Select "CHASE" → Verify grid check-in appears
- [ ] Verify position descriptions are clear
- [ ] Verify modal can be closed (cancels acceptance)

#### Grid Check-In
- [ ] After position selection, verify grid check-in modal
- [ ] Verify position is displayed correctly
- [ ] Verify instructions match position (Lead vs Chase)
- [ ] Tap "Check In to Grid"
- [ ] Verify check-in status appears
- [ ] Verify calibration message shows
- [ ] Verify "Start Run" button appears
- [ ] Verify modal cannot be closed without checking in

#### Complete Tandem Run
- [ ] After grid check-in, start run
- [ ] Complete drift run
- [ ] Submit run
- [ ] Verify run is linked to tandem challenge
- [ ] Verify opponent can see run status

#### Tandem Results
- [ ] Complete tandem run (both players)
- [ ] Verify tandem results modal appears automatically (forced display)
- [ ] Verify win/loss/tie status displays correctly
- [ ] Verify opponent name displays
- [ ] Test "Challenge Again" button → Verify creates new tandem with same opponent
- [ ] Test "Export" button → Verify share sheet appears
- [ ] Test "Close" (X) button → Verify modal closes
- [ ] Verify results modal cannot be dismissed without viewing
- [ ] Navigate to `/tandem-results?tandemId={id}`
- [ ] Verify detailed score comparison displays
- [ ] Verify score breakdown (Angle, Line, Style) shows
- [ ] Verify win rate updates after completion

---

### ✅ Team Tandem

#### Create Team
- [ ] Navigate to team tandem
- [ ] Create team
- [ ] Enter team name
- [ ] Select layout
- [ ] Add team members (2-6)
- [ ] Verify team creates
- [ ] Verify session ID is shown

#### Join Team
- [ ] Enter session ID
- [ ] Join team
- [ ] Verify member is added
- [ ] Verify team size updates

#### Team Run
- [ ] All members mark ready
- [ ] Start team run
- [ ] Complete run
- [ ] Submit run
- [ ] Verify team score calculates
- [ ] Verify team results display

#### Team Results
- [ ] View team results
- [ ] Verify all member scores display
- [ ] Verify team total score
- [ ] Verify multi-color GPS overlay
- [ ] Verify individual run links work

---

### ✅ Leaderboards

#### Global Leaderboard
- [ ] Navigate to leaderboards
- [ ] View Global section
- [ ] Verify rankings display
- [ ] Verify scores are correct
- [ ] Verify profile pictures display
- [ ] Filter by Friends/All
- [ ] Verify filter works

#### Battle Leaderboard
- [ ] View Battle section
- [ ] Verify wins display
- [ ] Verify win rates display
- [ ] Verify profile pictures display

#### Tandem Leaderboard
- [ ] View Tandem section
- [ ] Verify individual tandems display
- [ ] Verify team tandems display separately
- [ ] Verify scores are correct

#### Auto-Scroll
- [ ] View leaderboard
- [ ] Verify auto-scroll to user rank works
- [ ] Verify "Not yet ranked" displays if unranked

---

### ✅ Profile

#### Car Build
- [ ] Navigate to car build
- [ ] Enter car details
- [ ] Upload car picture
- [ ] Save changes
- [ ] Verify data persists

#### My Events
- [ ] Navigate to my events
- [ ] View bookmarked events
- [ ] Bookmark event
- [ ] Unbookmark event
- [ ] Verify changes persist

#### Invite Drivers
- [ ] Navigate to invite drivers
- [ ] Copy invite link
- [ ] Verify link copies
- [ ] Share via Instagram
- [ ] Share via Discord
- [ ] Share via SMS
- [ ] Verify sharing works

---

## Error Testing

### Network Errors
- [ ] Disable network
- [ ] Try to load data
- [ ] Verify error message displays
- [ ] Verify retry button works
- [ ] Re-enable network
- [ ] Verify data loads

### Validation Errors
- [ ] Try invalid email format
- [ ] Try short password
- [ ] Try empty required fields
- [ ] Verify error messages display
- [ ] Verify operations are prevented

### Edge Cases
- [ ] Test with no data (empty states)
- [ ] Test with maximum data (large lists)
- [ ] Test rapid button clicks
- [ ] Test navigation back/forward
- [ ] Test app backgrounding/foregrounding

---

## Performance Testing

### Load Times
- [ ] Measure initial app load
- [ ] Measure screen navigation
- [ ] Measure data loading
- [ ] Verify acceptable performance (< 2s for most operations)

### Memory
- [ ] Monitor memory usage
- [ ] Test with many runs loaded
- [ ] Verify no memory leaks
- [ ] Test app over extended period

### Battery
- [ ] Monitor battery usage during recording
- [ ] Verify GPS doesn't drain battery excessively
- [ ] Verify camera doesn't drain battery excessively

---

## Device-Specific Testing

### iOS
- [ ] Test on iOS device
- [ ] Test on iOS simulator
- [ ] Verify camera works
- [ ] Verify permissions work
- [ ] Verify performance

### Android
- [ ] Test on Android device
- [ ] Test on Android emulator
- [ ] Verify camera works
- [ ] Verify permissions work
- [ ] Verify performance

---

## Regression Testing

### Previous Features
- [ ] Verify all previously working features still work
- [ ] Test feature interactions
- [ ] Verify no breaking changes

### Data Persistence
- [ ] Close and reopen app
- [ ] Verify data persists
- [ ] Verify user stays logged in
- [ ] Verify runs are still accessible

---

## Reporting Issues

### When Reporting Bugs
1. **Description**: Clear description of the issue
2. **Steps to Reproduce**: Step-by-step instructions
3. **Expected Behavior**: What should happen
4. **Actual Behavior**: What actually happens
5. **Screenshots**: If applicable
6. **Device Info**: Device model, OS version
7. **App Version**: Current app version
8. **Logs**: Relevant log output

### Bug Template
```
**Bug Title**: [Brief description]

**Description**: 
[Detailed description]

**Steps to Reproduce**:
1. 
2. 
3. 

**Expected Behavior**:
[What should happen]

**Actual Behavior**:
[What actually happens]

**Device**: [Device model, OS version]
**App Version**: [Version number]
**Logs**: [Relevant logs]
```

---

## Testing Schedule

### Daily Testing
- Core features (scoring, history, profile)
- Critical bugs

### Weekly Testing
- All features
- Performance checks
- Edge cases

### Pre-Release Testing
- Complete checklist
- All error scenarios
- All device types
- Performance benchmarks

---

## Notes

- Keep detailed notes of any issues found
- Test on multiple devices when possible
- Test with different network conditions
- Test with different user scenarios
- Document any workarounds found

---

**Last Updated**: [Date]
**Version**: 1.0

