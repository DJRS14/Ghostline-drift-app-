# Testing Checklist - Ghostline Drift App

## Overview
This document provides a comprehensive testing checklist for all features in the Ghostline Drift App. Use this checklist to systematically test each feature and document any issues found.

**Last Updated:** 2024-01-XX  
**App Version:** 1.0.0

> **Note:** For detailed test scenarios on complex features (GHOST overlay, battles, tandems, team tandems, etc.), see `COMPLEX_FEATURE_TEST_SCENARIOS.md`

---

## Prerequisites

### Setup Checklist
- [ ] Supabase backend configured with API keys
- [ ] Database migrations run (`supabase_schema.sql`)
- [ ] RLS policies verified
- [ ] Test users created (at least 2-3 accounts)
- [ ] Test data populated (runs, friends, battles, tandems)
- [ ] Device/simulator ready (iOS or Android)
- [ ] Location services enabled
- [ ] Camera permissions granted
- [ ] Motion/sensor permissions granted
- [ ] Network connectivity verified

---

## 1. Authentication & User Management

### Sign Up
- [ ] Navigate to login screen
- [ ] Tap "Sign Up" button
- [ ] Enter valid email (e.g., `test1@yopmail.com`)
- [ ] Enter valid password (min 8 characters)
- [ ] Enter username
- [ ] Verify real-time validation feedback (email, password strength)
- [ ] Tap "Sign Up"
- [ ] Verify success toast notification
- [ ] Verify navigation to home screen
- [ ] Verify profile created in Supabase

**Error Cases:**
- [ ] Invalid email format → Shows error message
- [ ] Weak password → Shows strength indicator
- [ ] Existing email → Shows appropriate error
- [ ] Missing fields → Shows validation errors

### Sign In
- [ ] Navigate to login screen
- [ ] Enter valid credentials
- [ ] Tap "Sign In"
- [ ] Verify success navigation
- [ ] Verify user data loads correctly

**Error Cases:**
- [ ] Invalid credentials → Shows error
- [ ] Network error → Shows appropriate message

### Logout
- [ ] Navigate to Profile screen
- [ ] Tap "Log Out" button
- [ ] Verify confirmation (if applicable)
- [ ] Verify navigation to login screen
- [ ] Verify session cleared

---

## 2. Profile Management

### Profile View
- [ ] Navigate to Profile tab
- [ ] Verify profile picture displays
- [ ] Verify username displays correctly
- [ ] Verify email displays correctly
- [ ] Verify premium badge (if applicable)
- [ ] Verify all menu items visible

### Edit Profile Picture
- [ ] Tap profile picture
- [ ] Select "Camera" option
- [ ] Take photo
- [ ] Verify photo updates
- [ ] Select "Gallery" option
- [ ] Choose image
- [ ] Verify photo updates
- [ ] Verify upload to Supabase

**Error Cases:**
- [ ] Permission denied → Shows appropriate message
- [ ] Upload fails → Shows error

### Edit Username
- [ ] Tap edit icon next to username
- [ ] Enter new username
- [ ] Verify character count (max 30)
- [ ] Verify real-time validation
- [ ] Tap "Save"
- [ ] Verify success message
- [ ] Verify username updates

**Error Cases:**
- [ ] Invalid username → Shows error
- [ ] Username too long → Shows error
- [ ] Duplicate username → Shows error

### Car Build
- [ ] Navigate to "My Car Build"
- [ ] Upload car photo (camera/gallery)
- [ ] Enter car year
- [ ] Enter car make (required)
- [ ] Enter car model (required)
- [ ] Enter modifications (optional)
- [ ] Verify validation for all fields
- [ ] Tap "Save"
- [ ] Verify success message
- [ ] Verify data saved to profile

**Error Cases:**
- [ ] Missing required fields → Shows validation errors
- [ ] Invalid year → Shows error
- [ ] Upload fails → Shows error

### My Events
- [ ] Navigate to "My Events"
- [ ] Verify events list displays
- [ ] Toggle "Upcoming Events (Next 5)" checkbox
- [ ] Verify filter works correctly
- [ ] Tap share button
- [ ] Verify share functionality
- [ ] Verify empty state when no events

**Error Cases:**
- [ ] Network error → Shows retry option
- [ ] No events → Shows empty state

### Invite Drivers
- [ ] Navigate to "Invite Drivers"
- [ ] Verify invite link displays
- [ ] Tap "Copy Link"
- [ ] Verify toast notification
- [ ] Verify link copied to clipboard
- [ ] Tap "QR Code"
- [ ] Verify QR code modal opens
- [ ] Test SMS sharing
- [ ] Test Instagram sharing
- [ ] Test Discord sharing
- [ ] Test Facebook sharing
- [ ] Test Messenger sharing

---

## 3. Home Screen

### Display
- [ ] Verify rotating best score displays
- [ ] Verify score rotates every 30 seconds
- [ ] Verify all score variants display:
  - [ ] Best Solo Score
  - [ ] Battle Wins
  - [ ] Tandem Wins
  - [ ] Team Tandem Score
  - [ ] Longest Drift
  - [ ] Highest Speed
  - [ ] Highest Angle
- [ ] Verify feature cards display (2x3 grid)
- [ ] Verify sponsor logos scroll
- [ ] Verify total runs count

### Navigation
- [ ] Tap "Drift Scoring" card
- [ ] Verify navigation to scoring screen
- [ ] Tap "Run History" card
- [ ] Verify navigation to history screen
- [ ] Tap "Leaderboards" card
- [ ] Verify navigation to leaderboards
- [ ] Tap "Friends" card
- [ ] Verify navigation to friends screen
- [ ] Tap "Battles" card
- [ ] Verify navigation to battles screen
- [ ] Tap "Tandems" card
- [ ] Verify navigation to tandems screen

### Notifications
- [ ] Verify pending battle count badge
- [ ] Verify battle results modal (if applicable)
- [ ] Verify pending tandem count badge

---

## 4. Status Feature

### Status Selection
- [ ] Tap status icon in bottom tab bar
- [ ] Verify slide-up modal opens
- [ ] Select "Idle" status
- [ ] Verify status updates
- [ ] Select "Available" status
- [ ] Verify status updates
- [ ] Select "Drifting" status
- [ ] Verify status updates
- [ ] Select "Event Selection" status
- [ ] Verify event list displays
- [ ] Select an event
- [ ] Verify event selected
- [ ] Verify status indicator in tab bar

---

## 5. Drift Scoring

### Mode Selection
- [ ] Navigate to Drift Scoring
- [ ] Tap mode selector
- [ ] Verify all modes available:
  - [ ] Solo
  - [ ] Battle
  - [ ] Tandem
  - [ ] Team Tandem
  - [ ] Live Telemetry
- [ ] Select a mode
- [ ] Verify mode indicator updates

### Layout Selection
- [ ] Tap "Select Layout" button
- [ ] Verify layout search modal opens
- [ ] Search for layout
- [ ] Select a layout
- [ ] Verify layout selected
- [ ] Verify auto-start mode enabled
- [ ] Create new layout (if applicable)

### Calibration
- [ ] Verify calibration required message
- [ ] Tap "Calibrate" button
- [ ] Verify calibration process
- [ ] Verify calibration complete

### Recording
- [ ] Start recording (manual or auto)
- [ ] Verify recording indicator
- [ ] Verify telemetry data displays
- [ ] Verify GPS tracking active
- [ ] Stop recording
- [ ] Verify post-recording menu
- [ ] Verify run saved

**Error Cases:**
- [ ] No GPS signal → Shows appropriate message
- [ ] Calibration missing → Shows error
- [ ] Recording fails → Shows error

### Battle Mode
- [ ] Select Battle mode
- [ ] Verify battle layout required
- [ ] Select layout
- [ ] Verify battle opponent search
- [ ] Create battle challenge
- [ ] Verify battle created

### Tandem Mode
- [ ] Select Tandem mode
- [ ] Verify tandem layout required
- [ ] Select layout
- [ ] Verify opponent search
- [ ] Create tandem challenge
- [ ] Verify challenge created

### Team Tandem Mode
- [ ] Select Team Tandem mode
- [ ] Verify team session creation
- [ ] Create or join team session
- [ ] Verify team members display
- [ ] Verify ready status

---

## 6. Run History

### Display
- [ ] Navigate to Run History
- [ ] Verify runs list displays
- [ ] Verify skeleton loading (initial load)
- [ ] Verify pull-to-refresh works
- [ ] Verify empty state (if no runs)

### Filters
- [ ] Tap filter button
- [ ] Verify filter modal opens
- [ ] Test each filter:
  - [ ] Layout Name
  - [ ] Live Telemetry
  - [ ] Solo
  - [ ] Battle
  - [ ] Tandem
  - [ ] Team Tandem
  - [ ] Camera Overlay
- [ ] Verify filtered results
- [ ] Verify multiple filters work together

### Run Cards
- [ ] Verify GPS thumbnail displays
- [ ] Verify run type label
- [ ] Verify run metadata (score, opponent, etc.)
- [ ] Verify date displays
- [ ] Tap run card
- [ ] Verify navigation to run detail

### Run Actions
- [ ] Swipe or long-press run card
- [ ] Verify delete option
- [ ] Delete a run
- [ ] Verify run removed

---

## 7. Run Detail & GHOST Overlay

### Run Detail View
- [ ] Navigate to run detail
- [ ] Verify GPS track map displays
- [ ] Verify interactive map (if available)
- [ ] Verify play/pause controls
- [ ] Verify slider controls
- [ ] Verify IMU data grid (2x3)
- [ ] Verify run information
- [ ] Verify export/share button

### GHOST Overlay
- [ ] Tap "GHOST Overlay" toggle
- [ ] Verify selection modal opens
- [ ] Select up to 3 runs
- [ ] Verify runs selected
- [ ] Verify overlay displays
- [ ] Verify multi-color GPS tracks
- [ ] Verify track legend
- [ ] Verify ghost run IMU data
- [ ] Verify playback syncs with ghost runs

### Team Tandem Overlay
- [ ] Open team tandem run
- [ ] Verify all team member tracks display
- [ ] Verify multi-color tracks
- [ ] Verify team member legend

---

## 8. Camera Recording

### Camera Setup
- [ ] Navigate to Camera screen
- [ ] Verify camera permission requested
- [ ] Verify camera initializes
- [ ] Verify loading indicator during initialization
- [ ] Verify camera ready state

### Recording
- [ ] Calibrate device (if required)
- [ ] Tap record button
- [ ] Verify recording starts
- [ ] Verify GPS data in overlay
- [ ] Verify telemetry overlay
- [ ] Stop recording
- [ ] Verify recording stops

**Error Cases:**
- [ ] Camera not ready → Shows error
- [ ] Permission denied → Shows error
- [ ] Recording fails → Shows error

### Playback
- [ ] After recording, verify replay screen
- [ ] Verify video playback
- [ ] Verify GPS track map
- [ ] Verify overlay options
- [ ] Test play/pause
- [ ] Test slider controls
- [ ] Verify telemetry syncs with video

### Export
- [ ] Tap export button
- [ ] Verify export options
- [ ] Verify quality restrictions (720p free, 1080p pro)
- [ ] Verify GHOSTLINE stamp (free users)
- [ ] Test share functionality

---

## 9. Site Lap (Layout Creation)

### Recording
- [ ] Navigate to Site Lap
- [ ] Calibrate device
- [ ] Start recording
- [ ] Drive course
- [ ] Verify GPS points collected
- [ ] Stop recording
- [ ] Verify GPS track displays

### Interactive Map
- [ ] Verify MapView displays
- [ ] Verify GPS track polyline
- [ ] Verify map fits to track
- [ ] Tap on map to mark zones
- [ ] Verify zone markers display

### Zone Marking
- [ ] Select "Grid Box" zone type
- [ ] Tap on map
- [ ] Verify zone marked
- [ ] Mark Start Line
- [ ] Mark Finish Line
- [ ] Mark Inner Clips
- [ ] Mark Outer Clips
- [ ] Mark Decel Zones
- [ ] Verify zone list displays

### Saving Layout
- [ ] Tap "Save Layout"
- [ ] Enter layout name
- [ ] Verify validation
- [ ] Save layout
- [ ] Verify success message
- [ ] Verify layout saved
- [ ] Test "Like" button
- [ ] Verify like count updates

**Error Cases:**
- [ ] Missing start/finish → Shows error
- [ ] Invalid name → Shows error
- [ ] Save fails → Shows error

---

## 10. Friends System

### Friends List
- [ ] Navigate to Friends screen
- [ ] Verify friends list displays
- [ ] Verify skeleton loading
- [ ] Verify pull-to-refresh
- [ ] Verify empty state

### Filters
- [ ] Test "All Friends" filter
- [ ] Test "Favorites" filter
- [ ] Test "At Event" filter
- [ ] Verify filtered results

### Search Drivers
- [ ] Tap search button
- [ ] Enter search query
- [ ] Verify results display
- [ ] Verify profile pictures
- [ ] Verify car model displays
- [ ] Tap "Add Friend"
- [ ] Verify friend request sent

### Friend Requests
- [ ] Tap "Requests" button
- [ ] Verify pending requests display
- [ ] Accept a request
- [ ] Verify friend added
- [ ] Deny a request
- [ ] Verify request removed

### Friend Profile
- [ ] Tap on friend
- [ ] Verify friend profile opens
- [ ] Verify profile picture
- [ ] Verify car build information
- [ ] Test favorite/unfavorite
- [ ] Test remove friend
- [ ] Verify profile access restriction (non-friends)

---

## 11. Battles

### Battle List
- [ ] Navigate to Battles screen
- [ ] Verify battles list displays
- [ ] Verify skeleton loading
- [ ] Verify pull-to-refresh
- [ ] Verify empty state

### Create Battle
- [ ] Tap "Create Battle"
- [ ] Select layout
- [ ] Search for opponent
- [ ] Select opponent
- [ ] Verify win rate displays
- [ ] Create battle
- [ ] Verify battle created

### Accept/Deny Battle
- [ ] View pending battle
- [ ] Accept battle
- [ ] Verify battle accepted
- [ ] Deny battle
- [ ] Verify battle denied

### Battle Results
- [ ] Complete battle run
- [ ] Verify results modal displays
- [ ] Verify win/loss/tie status
- [ ] Test "Challenge Again"
- [ ] Test "Export"
- [ ] Test "Close"
- [ ] Verify results marked as viewed

---

## 12. Tandems

### Tandem List
- [ ] Navigate to Tandems screen
- [ ] Verify tandems list displays
- [ ] Verify skeleton loading
- [ ] Verify pull-to-refresh
- [ ] Verify empty state

### Create Tandem
- [ ] Tap "Create Challenge"
- [ ] Select layout
- [ ] Search for opponent
- [ ] Select opponent
- [ ] Create challenge
- [ ] Verify challenge created

### Accept Tandem
- [ ] View pending tandem
- [ ] Accept tandem
- [ ] Verify position selection modal
- [ ] Select "Lead" or "Chase"
- [ ] Verify "Head to Grid" modal
- [ ] Check in at grid
- [ ] Verify navigation to scoring

### Tandem Results
- [ ] Complete tandem run
- [ ] Verify results modal displays
- [ ] Verify detailed comparison
- [ ] Test "Challenge Again"
- [ ] Test "Export"
- [ ] Test "Close"

---

## 13. Team Tandem

### Team Session
- [ ] Navigate to Team Tandem screen
- [ ] Create team session
- [ ] Enter team name
- [ ] Select layout
- [ ] Invite team members
- [ ] Verify session created

### Join Team Session
- [ ] Enter team session ID
- [ ] Join session
- [ ] Verify joined successfully
- [ ] Verify member list

### Team Management
- [ ] Verify all members display
- [ ] Verify ready status
- [ ] Test "Head to Grid" check-in
- [ ] Verify ready status updates
- [ ] Start session (if team lead)
- [ ] Verify session starts

### Team Results
- [ ] Complete team run
- [ ] Verify team results display
- [ ] Verify team score
- [ ] Verify individual scores
- [ ] Verify multi-color GPS overlay
- [ ] Test "Challenge Again"
- [ ] Test "Export"

---

## 14. Leaderboards

### Global Leaderboard
- [ ] Navigate to Leaderboards
- [ ] Verify global leaderboard displays
- [ ] Verify skeleton loading
- [ ] Verify pull-to-refresh
- [ ] Verify "Not yet ranked" for unranked users
- [ ] Verify auto-scroll to user rank
- [ ] Test Friends/All filter

### Battle Leaderboard
- [ ] Switch to Battle tab
- [ ] Verify battle leaderboard displays
- [ ] Verify profile pictures
- [ ] Verify win counts
- [ ] Verify win rates
- [ ] Test Friends/All filter

### Tandem Leaderboard
- [ ] Switch to Tandem tab
- [ ] Verify individual tandem section
- [ ] Verify team tandem section
- [ ] Verify detailed information
- [ ] Test Friends/All filter

### Team Tandem Leaderboard
- [ ] Switch to Team Tandem tab
- [ ] Verify team names
- [ ] Verify team scores
- [ ] Verify member counts
- [ ] Test Friends/All filter

---

## 15. Live Telemetry

### Telemetry Display
- [ ] Navigate to Live Telemetry
- [ ] Verify compact layout
- [ ] Verify all data fits on screen
- [ ] Verify GPS track map
- [ ] Verify no data until recording starts

### Recording
- [ ] Calibrate device
- [ ] Start recording
- [ ] Verify telemetry updates
- [ ] Verify GPS track updates
- [ ] Stop recording
- [ ] Verify post-recording menu

---

## 16. UI/UX Features

### Pull-to-Refresh
- [ ] Test on History screen
- [ ] Test on Leaderboards screen
- [ ] Test on Battles screen
- [ ] Test on Tandems screen
- [ ] Test on Friends screen
- [ ] Verify refresh works correctly

### Skeleton Loading
- [ ] Verify skeleton cards on History
- [ ] Verify skeleton cards on Leaderboards
- [ ] Verify skeleton cards on Battles
- [ ] Verify skeleton cards on Tandems
- [ ] Verify skeleton cards on Friends

### Empty States
- [ ] Verify empty state on History
- [ ] Verify empty state on Leaderboards
- [ ] Verify empty state on Battles
- [ ] Verify empty state on Tandems
- [ ] Verify empty state on Friends
- [ ] Verify action buttons work

### Toast Notifications
- [ ] Verify success toasts
- [ ] Verify error toasts
- [ ] Verify info toasts
- [ ] Verify auto-dismiss
- [ ] Verify haptic feedback

### Offline Detection
- [ ] Disable network
- [ ] Verify offline banner displays
- [ ] Verify appropriate error messages
- [ ] Re-enable network
- [ ] Verify banner disappears

### Form Validation
- [ ] Test login form validation
- [ ] Test signup form validation
- [ ] Test profile edit validation
- [ ] Test car build validation
- [ ] Verify real-time feedback

---

## 17. Error Handling

### Network Errors
- [ ] Test with network disabled
- [ ] Verify error messages
- [ ] Verify retry options
- [ ] Test offline mode features

### Validation Errors
- [ ] Test invalid inputs
- [ ] Verify error messages
- [ ] Verify field highlighting

### Permission Errors
- [ ] Deny camera permission
- [ ] Deny location permission
- [ ] Verify appropriate messages

### API Errors
- [ ] Test with invalid credentials
- [ ] Test with expired tokens
- [ ] Verify error handling

---

## 18. Performance

### Loading Performance
- [ ] Test initial app load
- [ ] Test screen navigation speed
- [ ] Test data loading speed
- [ ] Verify no excessive delays

### Memory Performance
- [ ] Test with many runs
- [ ] Test with many friends
- [ ] Verify no memory leaks
- [ ] Test long session usage

### Battery Performance
- [ ] Test GPS usage
- [ ] Test sensor usage
- [ ] Test camera usage
- [ ] Verify reasonable battery drain

---

## 19. Cross-Platform Testing

### iOS
- [ ] Test on iOS device
- [ ] Test on iOS simulator
- [ ] Verify all features work
- [ ] Verify UI looks correct

### Android
- [ ] Test on Android device
- [ ] Test on Android emulator
- [ ] Verify all features work
- [ ] Verify UI looks correct

### Web (if applicable)
- [ ] Test on web browser
- [ ] Verify core features work
- [ ] Verify limitations documented

---

## 20. Edge Cases

### Data Edge Cases
- [ ] Test with no runs
- [ ] Test with no friends
- [ ] Test with no battles
- [ ] Test with very long usernames
- [ ] Test with special characters

### Time Edge Cases
- [ ] Test expired battles
- [ ] Test expired tandems
- [ ] Test old runs
- [ ] Test future dates

### Location Edge Cases
- [ ] Test with no GPS signal
- [ ] Test with poor GPS signal
- [ ] Test with GPS drift
- [ ] Test at different locations

---

## Issue Tracking

### Critical Issues
| Issue | Description | Screen | Status |
|-------|-------------|--------|--------|
|       |             |        |        |
|       |             |        |        |

### High Priority Issues
| Issue | Description | Screen | Status |
|-------|-------------|--------|--------|
|       |             |        |        |

### Medium Priority Issues
| Issue | Description | Screen | Status |
|-------|-------------|--------|--------|
|       |             |        |        |

### Low Priority Issues
| Issue | Description | Screen | Status |
|-------|-------------|--------|--------|
|       |             |        |        |

---

## Testing Summary

### Test Date: _______________
### Tester: _______________
### Device: _______________
### OS Version: _______________
### App Version: _______________

### Overall Status
- [ ] All critical features working
- [ ] All high-priority features working
- [ ] Minor issues documented
- [ ] Ready for next phase

### Notes
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________

---

## Next Steps After Testing

1. **Review Issues**
   - Prioritize critical issues
   - Assign fixes
   - Document solutions

2. **Fix Issues**
   - Fix critical bugs first
   - Address high-priority issues
   - Polish minor issues

3. **Re-test**
   - Re-test fixed issues
   - Verify no regressions
   - Complete full test cycle

4. **Documentation**
   - Update user documentation
   - Update developer documentation
   - Create release notes

5. **Deployment**
   - Prepare for production
   - Configure environment
   - Deploy to app stores

---

**End of Testing Checklist**
