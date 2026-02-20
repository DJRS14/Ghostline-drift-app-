# Verification Checklist - Manual Testing

## Overview
This document provides a comprehensive verification checklist for manually testing all features of the Ghostline Drift App. Use this checklist to verify that all implemented features work correctly end-to-end.

---

## Prerequisites

### Setup Requirements
- [ ] Supabase backend configured with API keys
- [ ] Database schema applied (`supabase_schema.sql`)
- [ ] RLS policies configured correctly
- [ ] Test users created (at least 2-3 accounts)
- [ ] Test data populated (runs, friends, battles, tandems)
- [ ] Device permissions granted (camera, location, motion)

### Test Accounts
- [ ] Account 1: Primary test user
- [ ] Account 2: Secondary test user (for battles/tandems)
- [ ] Account 3: Additional test user (for team tandem)

---

## Phase 1: Foundation & UI Polish ✅

### Home Screen
- [ ] Home screen loads correctly
- [ ] Total runs displays correct count from run history
- [ ] Best score rotates every 30 seconds
- [ ] All score variants display correctly (11 variants)
- [ ] Random variant selected on app open
- [ ] 2x3 grid layout persists correctly
- [ ] All feature cards display correctly
- [ ] Premium badges show for premium features
- [ ] Notification badges show for pending battles/tandems
- [ ] Profile icon in top-right navigates to profile
- [ ] Bluetooth icon shows connection status

### Headers & Navigation
- [ ] No "(Tabs)" text in headers (verified clean)
- [ ] Back buttons work correctly
- [ ] Tab navigation works correctly
- [ ] Deep linking works (if applicable)

---

## Phase 2: Home Screen Enhancements ✅

### Rotating Best Score
- [ ] Score rotates every 30 seconds
- [ ] All variants display:
  - [ ] Best Solo Score
  - [ ] Battle Wins
  - [ ] Tandem Wins
  - [ ] Team Tandem Score
  - [ ] Longest Drift
  - [ ] Highest Speed
  - [ ] Highest Angle
  - [ ] Global Rank
  - [ ] Battle Rank
  - [ ] Tandem Rank
  - [ ] Team Tandem Rank
- [ ] Random variant selected on app open
- [ ] Variants with 0 values are filtered out (except ranks)

---

## Phase 3: Status Feature ✅

### Status Modal
- [ ] Status tab shows in bottom bar
- [ ] Status indicator dot appears on tab icon
- [ ] Slide-up modal appears when status tab pressed
- [ ] Handle bar is visible and draggable
- [ ] Modal closes when backdrop tapped
- [ ] Modal closes when X button pressed

### Status Options
- [ ] "Idle" status:
  - [ ] Selects correctly
  - [ ] Indicator dot appears gray
  - [ ] Status saves to database
- [ ] "Available" status:
  - [ ] Selects correctly
  - [ ] Indicator dot appears green
  - [ ] Status saves to database
- [ ] "Drifting" status:
  - [ ] Selects correctly
  - [ ] Indicator dot appears primary color
  - [ ] Status saves to database
- [ ] "Event Selection" status:
  - [ ] Selects correctly
  - [ ] Event list appears
  - [ ] Event selection works
  - [ ] Status updates to 'event_selection'
  - [ ] Selected event saves to database

### Status Persistence
- [ ] Status persists after app restart
- [ ] Status indicator updates in tab bar
- [ ] Status displays correctly in friends list

---

## Phase 4: Live Telemetry Updates ✅

### Telemetry Screen
- [ ] Screen loads correctly
- [ ] No data captured until recording starts
- [ ] Calibration field is compact
- [ ] GPS track map displays during recording
- [ ] Map shows current location
- [ ] Map shows recorded polyline
- [ ] Post-recording menu appears
- [ ] Menu has proper header with X button
- [ ] "Start New Run" works
- [ ] "View Run" navigates correctly
- [ ] "Export" works

### Data Capture
- [ ] Telemetry data only captured when recording
- [ ] GPS points recorded correctly
- [ ] Sensor data recorded correctly
- [ ] No data displayed before recording starts

---

## Phase 5: Drift Scoring Overhaul ✅

### Scoring Screen
- [ ] Screen loads correctly
- [ ] Mode selection works (Solo, Battle, Tandem, Team Tandem)
- [ ] Calibration field is compact
- [ ] Layout dropdown in calibration card
- [ ] Layout search works
- [ ] Layout selection works
- [ ] Auto-start mode activates when layout selected
- [ ] Mode indicator shows auto-detect status:
  - [ ] "SOLO AUTO DETECT"
  - [ ] "BATTLE AUTO DETECT"
  - [ ] "TANDEM AUTO DETECT"
  - [ ] "TEAM TANDEM AUTO DETECT"
- [ ] Start button hidden in auto-start mode
- [ ] Manual start mode works
- [ ] Post-recording menu has header with X button
- [ ] Layouts save under current event

### Layout Integration
- [ ] Layout search works
- [ ] Layout selection required for battle/tandem
- [ ] Layout creation from Site Lap works
- [ ] Layouts appear in dropdown

---

## Phase 6: Battle Mode Overhaul ✅

### Battle Screen
- [ ] Screen loads correctly
- [ ] Loading states display during operations
- [ ] Error states display with retry button
- [ ] Filter icons show (Users for Friends, MapPin for Event)
- [ ] Online status indicator shows in driver search
- [ ] "At same event" badge appears for matching events
- [ ] Battle results modal displays when results available
- [ ] Battle results modal has:
  - [ ] Win/loss status
  - [ ] Opponent name
  - [ ] Date
  - [ ] Challenge Again button
  - [ ] Export button
  - [ ] Close button

### Battle Creation
- [ ] Create battle button works
- [ ] Layout selection required
- [ ] Layout search works
- [ ] Opponent search works
- [ ] Friend filter works
- [ ] Event filter works
- [ ] Battle creation succeeds
- [ ] Battle appears in pending list

### Battle Acceptance/Denial
- [ ] Accept battle works
- [ ] Deny battle works
- [ ] Navigation to scoring screen works
- [ ] Layout requirement enforced
- [ ] Auto-start mode enforced

### Battle Results
- [ ] Results modal displays automatically
- [ ] Win/loss/tie displays correctly
- [ ] Challenge Again creates new battle
- [ ] Export shares correctly
- [ ] Close button works
- [ ] Results marked as viewed

---

## Phase 7: Tandem Mode ✅

### Tandem Screen
- [ ] Screen loads correctly
- [ ] Loading states display during operations
- [ ] Error states display with retry button
- [ ] Pending tandems display correctly
- [ ] Active tandems display correctly
- [ ] Completed tandems display correctly
- [ ] Filter by friends works
- [ ] User win rate displays correctly

### Tandem Creation
- [ ] Create challenge button works
- [ ] Layout selection required
- [ ] Opponent search works
- [ ] Challenge creation succeeds

### Tandem Acceptance
- [ ] Accept tandem works
- [ ] Position selection modal appears:
  - [ ] Lead option available
  - [ ] Chase option available
  - [ ] Selection works
- [ ] Grid check-in modal appears:
  - [ ] Check-in button works
  - [ ] Auto-calibration message appears
- [ ] Navigation to scoring screen works
- [ ] Position parameter passed correctly

### Tandem Results
- [ ] Results modal displays automatically
- [ ] Win/loss/tie displays correctly
- [ ] Challenge Again creates new tandem
- [ ] Export shares correctly
- [ ] Close button works
- [ ] Results marked as viewed
- [ ] Navigation to tandem-results screen works
- [ ] Detailed comparison displays correctly

---

## Phase 8: Team Tandem Mode ⚠️ (Needs Verification)

### Team Tandem Screen
- [ ] Screen loads correctly
- [ ] Loading states display during operations
- [ ] Error states display with retry button
- [ ] Create team button works
- [ ] Join team button works
- [ ] Team session displays correctly
- [ ] Team members list displays
- [ ] Layout selection required
- [ ] Team name input works

### Team Creation
- [ ] Create team modal opens
- [ ] Team name input works
- [ ] Layout selection works
- [ ] Friend selection works
- [ ] Driver search works
- [ ] 2-6 driver requirement enforced
- [ ] Team creation succeeds
- [ ] Team session appears

### Team Joining
- [ ] Join team modal opens
- [ ] Session ID input works
- [ ] Team joining succeeds
- [ ] Member appears in team list

### Team Member Management
- [ ] Team members display correctly
- [ ] Ready status displays (if implemented)
- [ ] "Head to Grid" check-in works (verify)
- [ ] Driver status shows in team list (verify)
- [ ] Team lead can start session
- [ ] All members can submit runs

### Team Results
- [ ] Results screen loads correctly
- [ ] Team score displays correctly
- [ ] Individual member scores display
- [ ] Multi-color GPS overlay works
- [ ] Challenge again button (verify)
- [ ] Export button (verify)
- [ ] X/Close button (verify)

### Auto-Detect Mode
- [ ] "TEAM TANDEM AUTO DETECT" shows in scoring screen (verify)
- [ ] Mode indicator updates correctly (verify)

---

## Phase 9: Site Lap Feature ⚠️ (Needs Verification)

### Site Lap Screen
- [ ] Screen loads correctly
- [ ] Calibration required message shows if not calibrated
- [ ] Calibrate button works
- [ ] Recording from Grid Box works
- [ ] GPS-only data capture (no angle)
- [ ] Recording stops correctly

### Interactive Map
- [ ] Map displays correctly
- [ ] GPS track line displays
- [ ] Map is interactive (zoom, pan)
- [ ] Zone marking works:
  - [ ] Grid Box
  - [ ] Start Line
  - [ ] Finish Line
  - [ ] Inner Clip
  - [ ] Outer Clip
  - [ ] Decel Zone
- [ ] Zone icons display correctly
- [ ] Zone markers appear on map

### Layout Saving
- [ ] Save button works
- [ ] Start and finish line required validation works
- [ ] Layout name input works
- [ ] Layout saves successfully
- [ ] Layout auto-syncs to current event
- [ ] Like button works
- [ ] Like count displays correctly

### Layout Search
- [ ] Layout search by name works (verify)
- [ ] Layout search by likes works (verify)
- [ ] Layout appears in scoring dropdown

---

## Phase 10: Leaderboards Updates ✅

### Leaderboard Screen
- [ ] Screen loads correctly
- [ ] Loading state displays
- [ ] Tabs work (Global, Battle, Tandem)
- [ ] "Not yet ranked" displays for unranked users
- [ ] Auto-scroll to user rank works
- [ ] Friends/All filter works
- [ ] Tandem section separation works:
  - [ ] Individual Tandem section
  - [ ] Team Tandem section

### Leaderboard Displays
- [ ] Global leaderboard:
  - [ ] Profile pictures display
  - [ ] Usernames display
  - [ ] Scores display correctly
- [ ] Battle leaderboard:
  - [ ] Profile pictures display
  - [ ] Usernames display
  - [ ] Total wins display
  - [ ] Win rate percentage displays
- [ ] Tandem Individual:
  - [ ] Profile pictures display
  - [ ] Usernames display
  - [ ] Tandem wins display
  - [ ] Win rate displays
- [ ] Team Tandem:
  - [ ] Team name displays (left)
  - [ ] Score displays (right)
  - [ ] Member count displays (below name)

---

## Phase 11: Run History Updates ⚠️ (Needs Verification)

### History Screen
- [ ] Screen loads correctly
- [ ] Loading state displays
- [ ] All runs display correctly
- [ ] Filter button works
- [ ] Filter modal opens
- [ ] Filter checkboxes work:
  - [ ] Layout Name
  - [ ] Live Telemetry
  - [ ] Solo
  - [ ] Battle
  - [ ] Tandem
  - [ ] Team Tandem
  - [ ] Camera Overlay
- [ ] Filter badge appears when filters active
- [ ] Clear filters button works

### Run Display Cards
- [ ] Live Telemetry:
  - [ ] GPS map thumbnail displays
  - [ ] Top speed displays
  - [ ] Date displays
- [ ] Solo:
  - [ ] GPS map thumbnail displays
  - [ ] End score displays
  - [ ] Highest multiplier displays
  - [ ] Date displays
- [ ] Battle:
  - [ ] GPS map thumbnail displays
  - [ ] Win/loss displays
  - [ ] Opponent name displays
  - [ ] Date displays
- [ ] Tandem:
  - [ ] GPS map thumbnail displays
  - [ ] Win/loss displays
  - [ ] Opponent name displays
  - [ ] Date displays
- [ ] Team Tandem:
  - [ ] GPS map thumbnail displays
  - [ ] Team name displays
  - [ ] Total score displays
  - [ ] Date displays
- [ ] Camera Overlay:
  - [ ] GPS map thumbnail displays
  - [ ] Top speed displays
  - [ ] Date displays

### Run Detail Screen
- [ ] Screen loads correctly
- [ ] Large GPS track map displays
- [ ] Play/pause controls work
- [ ] Slider controls work
- [ ] 2x3 grid of IMU data displays:
  - [ ] Speed
  - [ ] Angle
  - [ ] G-Force
  - [ ] Avg Speed
  - [ ] Duration
  - [ ] GPS Points
- [ ] IMU data synced with map position
- [ ] Export/share button works

### GHOST Overlay
- [ ] GHOST overlay toggle works
- [ ] Selection modal opens
- [ ] Up to 3 runs can be selected
- [ ] GPS track maps overlay correctly:
  - [ ] Current run (blue)
  - [ ] Ghost run 1 (green)
  - [ ] Ghost run 2 (yellow)
- [ ] IMU data displays for each run
- [ ] Colors match between tracks and IMU data
- [ ] Play/pause controls work with overlay
- [ ] Slider controls work with overlay

### Battle/Tandem Views
- [ ] GHOST overlay option appears
- [ ] Color-coded GPS tracks work (blue/green)
- [ ] Team tandem multi-color overlay works:
  - [ ] Blue, Red, Green, Yellow, Pink, White
  - [ ] Legend displays correctly

---

## Phase 12: Camera Overlay Updates ✅

### Camera Screen
- [ ] Screen loads correctly
- [ ] Camera initializes correctly
- [ ] Loading indicator shows during initialization
- [ ] Calibration required message shows
- [ ] Calibrate button works
- [ ] Recording starts correctly
- [ ] Recording stops correctly
- [ ] Video saves correctly

### GPS Data Overlay
- [ ] GPS data displays in top left during recording
- [ ] GPS coordinates display
- [ ] Speed displays
- [ ] Angle displays
- [ ] G-force displays

### Post-Recording Menu
- [ ] Menu appears after recording
- [ ] "Watch Replay" button works
- [ ] "Export" button works
- [ ] "X" button closes menu

### Replay Screen
- [ ] Video playback works
- [ ] GPS track map displays after recording
- [ ] Overlay options dropdown works
- [ ] Overlay checkboxes work:
  - [ ] GPS Map
  - [ ] Speed
  - [ ] Angle
  - [ ] Duration
  - [ ] G-Force
  - [ ] GHOSTLINE Stamp
- [ ] Selected overlays display correctly
- [ ] Play/pause controls work
- [ ] Slider controls work
- [ ] Export quality restrictions work:
  - [ ] Free users: 720p with logo stamp
  - [ ] Pro users: 1080p (record quality)

---

## Phase 13: Profile Page Overhaul ⚠️ (Needs Verification)

### Profile Screen
- [ ] Screen loads correctly
- [ ] Profile picture displays
- [ ] Username displays
- [ ] Email displays
- [ ] Premium badge displays (if applicable)

### Profile Picture
- [ ] Edit button works
- [ ] Gallery selection works
- [ ] Camera selection works
- [ ] Upload works
- [ ] Picture updates correctly

### Username Editing
- [ ] Edit pencil icon works
- [ ] Username input works
- [ ] Validation works
- [ ] Save works
- [ ] Username updates correctly

### Car Build Page
- [ ] Navigation works
- [ ] Car photo upload works
- [ ] Year input works
- [ ] Make input works
- [ ] Model input works
- [ ] Mods input works
- [ ] Save button works
- [ ] Data saves correctly

### My Events Page
- [ ] Navigation works
- [ ] Bookmarked events display
- [ ] "Upcoming Events" checkbox works (verify)
- [ ] Export/share functionality works (verify)
- [ ] Event details display correctly

### Invite Drivers Page
- [ ] Navigation works
- [ ] Shareable link works
- [ ] QR code generation works (verify)
- [ ] SMS sharing works
- [ ] Instagram sharing works
- [ ] Discord sharing works
- [ ] Link copies to clipboard

---

## Phase 14: Friends System Overhaul ⚠️ (Needs Verification)

### Friends Screen
- [ ] Screen loads correctly
- [ ] Friends list displays
- [ ] Active friends show green dot
- [ ] Event badge shows for same event
- [ ] Filter dropdown works:
  - [ ] All Friends
  - [ ] Favorites
  - [ ] Drivers at your event
- [ ] Search button works
- [ ] Requests button works
- [ ] Badge shows request count

### Friend Profile View
- [ ] Navigation works
- [ ] Profile picture displays
- [ ] Username displays
- [ ] Car build information displays (verify)
- [ ] Favorite star works (top right)
- [ ] Remove friend button works (bottom)
- [ ] Favorite/unfavorite works

### Driver Search
- [ ] Search modal opens
- [ ] Search by name works
- [ ] Results display:
  - [ ] Profile picture
  - [ ] Car model
- [ ] Add friend button works
- [ ] Profile access disabled until friend added (verify)

### Friend Requests
- [ ] Requests modal opens
- [ ] Pending requests display:
  - [ ] Profile picture
  - [ ] Car model
- [ ] Accept button works (green checkmark)
- [ ] Deny button works (red X)
- [ ] Request count updates

### Home Screen Integration
- [ ] Friends card replaces Profile card
- [ ] Friends card navigates to friends screen
- [ ] Card displays friend count

---

## Error Handling & Edge Cases

### Network Errors
- [ ] Offline mode works correctly
- [ ] Network error messages display
- [ ] Retry buttons work
- [ ] Loading states show during API calls

### Validation Errors
- [ ] Form validation works
- [ ] Error messages display clearly
- [ ] Invalid inputs prevented
- [ ] UUID validation works

### Empty States
- [ ] Empty states display correctly
- [ ] Helpful messages show
- [ ] Actions available in empty states

### Edge Cases
- [ ] Maximum limits enforced (team size, ghost runs)
- [ ] Boundary conditions handled
- [ ] Race conditions handled
- [ ] Concurrent operations handled

---

## Performance Testing

### Load Times
- [ ] App startup time acceptable
- [ ] Screen navigation smooth
- [ ] Data loading fast
- [ ] Image loading optimized

### Memory Usage
- [ ] No memory leaks
- [ ] Large lists render efficiently
- [ ] Images don't cause memory issues

### Battery Usage
- [ ] GPS usage efficient
- [ ] Camera usage efficient
- [ ] Background operations optimized

---

## Device Testing

### iOS
- [ ] App runs on iOS
- [ ] Camera works on iOS
- [ ] Permissions work correctly
- [ ] Performance acceptable

### Android
- [ ] App runs on Android
- [ ] Camera works on Android
- [ ] Permissions work correctly
- [ ] Performance acceptable

### Different Screen Sizes
- [ ] Layout works on small screens
- [ ] Layout works on large screens
- [ ] Text readable on all sizes
- [ ] Buttons tappable on all sizes

---

## Security Testing

### Authentication
- [ ] Tokens stored securely
- [ ] Session management works
- [ ] Logout clears data correctly

### Data Protection
- [ ] Sensitive data encrypted
- [ ] API keys not exposed
- [ ] User data protected

### Input Validation
- [ ] SQL injection prevented
- [ ] XSS prevented
- [ ] Input sanitization works

---

## Notes

_Add any additional notes or observations during testing:_

1. 
2. 
3. 

---

## Testing Summary

**Date:** _______________
**Tester:** _______________
**Device:** _______________
**OS Version:** _______________

**Total Tests:** _______________
**Passed:** _______________
**Failed:** _______________
**Needs Verification:** _______________

**Critical Issues Found:**
1. 
2. 
3. 

**Minor Issues Found:**
1. 
2. 
3. 

---

**Last Updated:** Current
**Status:** Ready for comprehensive testing

