# Battle Mode Testing Plan

## Overview
This document outlines comprehensive testing procedures for the Battle Mode features implemented in the Ghostline Drift App. All features should be tested on both iOS and Android devices.

---

## 1. Battle Creation & Selection

### 1.1 Layout Selection Requirement
**Test Case:** Battle mode requires layout selection
- [ ] Navigate to Drift Scoring screen
- [ ] Select "Battle" mode
- [ ] Verify that layout dropdown appears
- [ ] Verify that layout selection is marked as "(Required)"
- [ ] Attempt to start recording without layout selected
- [ ] Verify error message appears: "Layout selection is required for Battle mode"
- [ ] Select a layout
- [ ] Verify mode automatically switches to "auto start"
- [ ] Verify "Mode: BATTLE AUTO DETECT" is displayed

### 1.2 Battle Type Selection (One and Done vs Best of 3)
**Test Case:** User can select battle format
- [ ] Navigate to Battles screen
- [ ] Select a layout from dropdown
- [ ] Tap "Search Drivers to Battle"
- [ ] Search for a friend
- [ ] Tap on a friend to challenge
- [ ] Verify modal appears with "One and Done" and "Best of 3" options
- [ ] Select "One and Done"
- [ ] Verify battle is created successfully
- [ ] Repeat process and select "Best of 3"
- [ ] Verify battle is created with correct format

### 1.3 Friend Requirement
**Test Case:** Non-friends cannot be challenged
- [ ] Navigate to Battles screen
- [ ] Search for a user who is not a friend
- [ ] Tap on non-friend user
- [ ] Verify alert appears: "Add Friend First"
- [ ] Tap "Add Friend"
- [ ] Verify friend request is sent
- [ ] Verify user cannot challenge until friend request is accepted
- [ ] After friend accepts, verify challenge option becomes available

---

## 2. Battle List & Display

### 2.1 Battle List Display
**Test Case:** Battles are displayed correctly
- [ ] Navigate to Battles screen
- [ ] Verify all battles are listed
- [ ] Verify battles show:
  - Opponent username
  - Battle status (Pending, Accepted, Completed, Denied)
  - Creation date
  - Layout name (if selected)
- [ ] Verify pending battles appear first in list
- [ ] Verify battles are sorted by date (newest first)

### 2.2 Battle Status Badges
**Test Case:** Status badges display correct colors
- [ ] Verify pending battles show appropriate badge
- [ ] Verify completed battles show green (won) or red (lost)
- [ ] Verify accepted battles show appropriate styling
- [ ] Verify denied battles show appropriate styling

### 2.3 Win Rate Display
**Test Case:** Win rates are displayed for completed battles
- [ ] View a completed battle
- [ ] Verify win rate percentage is displayed
- [ ] Verify win rate is calculated correctly
- [ ] Verify win rate appears in user search results

### 2.4 Profile Pictures
**Test Case:** Profile pictures display (when available)
- [ ] Verify profile pictures appear in battle list
- [ ] Verify fallback UI when profile picture is not available
- [ ] Verify profile pictures appear in user search

---

## 3. Battle Acceptance & Denial

### 3.1 Accept Battle
**Test Case:** User can accept battle challenges
- [ ] Receive a battle challenge (as opponent)
- [ ] Navigate to Battles screen
- [ ] Verify pending battle appears with "Accept" and "Deny" buttons
- [ ] Tap "Accept"
- [ ] Verify alert confirms acceptance
- [ ] Verify battle status changes to "Accepted"
- [ ] Verify navigation to scoring screen occurs
- [ ] Verify pending battle count decreases

### 3.2 Deny Battle
**Test Case:** User can deny battle challenges
- [ ] Receive a battle challenge
- [ ] Tap "Deny"
- [ ] Verify alert confirms denial
- [ ] Verify battle status changes to "Denied"
- [ ] Verify battle remains visible until 24-hour expiration
- [ ] Verify pending battle count decreases

### 3.3 Expiration Handling
**Test Case:** Battles expire after 24 hours
- [ ] Create a battle challenge
- [ ] Wait for 24 hours (or manually adjust system time)
- [ ] Verify expired battles are filtered out
- [ ] Verify expiration warning appears for battles expiring soon (< 1 hour)
- [ ] Verify expired battles cannot be accepted

---

## 4. Notification Badge

### 4.1 Pending Battle Badge
**Test Case:** Red notification badge appears on Drift Scoring card
- [ ] Receive a pending battle challenge
- [ ] Navigate to home screen
- [ ] Verify red notification badge appears on "Drift Scoring" card
- [ ] Verify badge shows correct count (e.g., "1", "2", "99+")
- [ ] Accept or deny the battle
- [ ] Verify badge count decreases
- [ ] Verify badge disappears when count reaches 0

### 4.2 Badge Update on Screen Focus
**Test Case:** Badge updates when returning to home screen
- [ ] Have pending battles
- [ ] Navigate away from home screen
- [ ] Accept/deny battles from Battles screen
- [ ] Return to home screen
- [ ] Verify badge count updates correctly

---

## 5. Battle Results Modal

### 5.1 Forced Display on App Open
**Test Case:** Results modal appears on app open
- [ ] Complete a battle (win or lose)
- [ ] Close the app
- [ ] Reopen the app
- [ ] Verify battle results modal appears immediately
- [ ] Verify modal cannot be dismissed without action
- [ ] Verify modal shows:
  - Opponent name
  - Win/Loss status
  - Battle date
  - Appropriate styling (green for win, red for loss)

### 5.2 Modal Actions
**Test Case:** All modal actions work correctly
- [ ] View battle results modal
- [ ] Tap "Challenge Again"
  - [ ] Verify modal closes
  - [ ] Verify navigation to Battles screen
  - [ ] Verify results are marked as viewed
- [ ] Tap "Export (Share)"
  - [ ] Verify share sheet appears
  - [ ] Verify share message includes battle result
- [ ] Tap "X" (Close)
  - [ ] Verify modal closes
  - [ ] Verify results are marked as viewed
  - [ ] Verify modal does not reappear

### 5.3 Multiple Completed Battles
**Test Case:** Only most recent unviewed result is shown
- [ ] Complete multiple battles
- [ ] Close app
- [ ] Reopen app
- [ ] Verify only most recent unviewed result is shown
- [ ] Dismiss modal
- [ ] Verify next unviewed result appears (if any)

---

## 6. Battle Search & Filtering

### 6.1 Friend Filter
**Test Case:** Filter battles by friends
- [ ] Navigate to Battles screen
- [ ] Tap "Friends" filter
- [ ] Verify only battles with friends are shown
- [ ] Tap "All" filter
- [ ] Verify all battles are shown

### 6.2 Event Filter
**Test Case:** Filter battles by event (when implemented)
- [ ] Navigate to Battles screen
- [ ] Tap "Event" filter
- [ ] Verify only battles at current event are shown
- [ ] Verify filter works correctly with event status

### 6.3 User Search
**Test Case:** Search for users to battle
- [ ] Navigate to Battles screen
- [ ] Select a layout
- [ ] Tap "Search Drivers to Battle"
- [ ] Type in search field
- [ ] Verify results filter as you type
- [ ] Verify friends appear first
- [ ] Verify non-friends show "Add Friend" option
- [ ] Verify win rates are displayed for friends

---

## 7. Layout Integration

### 7.1 Layout Selection in Battle Mode
**Test Case:** Layout selection works in battle mode
- [ ] Navigate to Battles screen
- [ ] Tap layout dropdown
- [ ] Verify layout search modal appears
- [ ] Search for layouts
- [ ] Select a layout
- [ ] Verify layout name appears in dropdown
- [ ] Verify "Create Layout" option is available
- [ ] Verify layouts are filtered by current event (when event is set)

### 7.2 Layout Requirement Enforcement
**Test Case:** Battle cannot be created without layout
- [ ] Navigate to Battles screen
- [ ] Do not select a layout
- [ ] Tap "Search Drivers to Battle"
- [ ] Select a friend
- [ ] Verify alert: "Layout Required"
- [ ] Select a layout
- [ ] Verify battle creation proceeds

---

## 8. Auto-Start Mode

### 8.1 Auto-Start Activation
**Test Case:** Auto-start activates when layout is selected
- [ ] Navigate to Drift Scoring screen
- [ ] Select "Battle" mode
- [ ] Select a layout
- [ ] Verify recording mode switches to "auto"
- [ ] Verify "Start" button is hidden
- [ ] Verify "Mode: BATTLE AUTO DETECT" is displayed

### 8.2 Auto-Start Recording
**Test Case:** Recording starts automatically when drift is detected
- [ ] Set up battle mode with layout selected
- [ ] Calibrate device
- [ ] Begin drifting
- [ ] Verify recording starts automatically
- [ ] Verify mode indicator shows "BATTLE AUTO DETECT"
- [ ] Verify telemetry data is captured

---

## 9. Error Handling

### 9.1 Network Errors
**Test Case:** App handles network errors gracefully
- [ ] Disable network connection
- [ ] Attempt to create battle
- [ ] Verify user-friendly error message
- [ ] Attempt to accept/deny battle
- [ ] Verify error handling
- [ ] Re-enable network
- [ ] Verify operations complete successfully

### 9.2 Invalid States
**Test Case:** App handles invalid battle states
- [ ] Attempt to accept already-accepted battle
- [ ] Verify appropriate error message
- [ ] Attempt to challenge yourself
- [ ] Verify error prevention
- [ ] Attempt to create battle with expired layout
- [ ] Verify error handling

---

## 10. Performance & Edge Cases

### 10.1 Large Battle Lists
**Test Case:** App handles many battles efficiently
- [ ] Create 50+ battles
- [ ] Navigate to Battles screen
- [ ] Verify list loads quickly
- [ ] Verify scrolling is smooth
- [ ] Verify filters work correctly with large lists

### 10.2 Concurrent Battles
**Test Case:** Multiple battles can be managed simultaneously
- [ ] Create multiple pending battles
- [ ] Accept some, deny others
- [ ] Verify all states update correctly
- [ ] Verify notification badge shows correct count

### 10.3 Battle Expiration Edge Cases
**Test Case:** Edge cases around expiration
- [ ] Create battle with 1 minute until expiration
- [ ] Verify warning appears
- [ ] Verify battle expires correctly
- [ ] Verify expired battle is removed from list

---

## 11. Integration Testing

### 11.1 Battle Flow End-to-End
**Test Case:** Complete battle flow works
1. [ ] User A selects layout
2. [ ] User A searches for User B
3. [ ] User A sends challenge to User B
4. [ ] User B receives notification badge
5. [ ] User B navigates to Battles screen
6. [ ] User B accepts challenge
7. [ ] Both users complete their runs
8. [ ] Battle results are calculated
9. [ ] Winner receives results modal on app open
10. [ ] Results can be shared
11. [ ] Battle appears in history

### 11.2 Cross-Device Testing
**Test Case:** Battles work across devices
- [ ] Create battle on Device A
- [ ] Accept battle on Device B
- [ ] Verify both devices show correct state
- [ ] Complete battle on both devices
- [ ] Verify results sync correctly

---

## 12. UI/UX Testing

### 12.1 Visual Consistency
**Test Case:** UI elements are consistent
- [ ] Verify all buttons use consistent styling
- [ ] Verify colors match theme (light/dark)
- [ ] Verify fonts are consistent
- [ ] Verify spacing is appropriate
- [ ] Verify icons are properly sized

### 12.2 Responsive Design
**Test Case:** UI works on different screen sizes
- [ ] Test on small phone (iPhone SE)
- [ ] Test on large phone (iPhone Pro Max)
- [ ] Test on tablet (iPad)
- [ ] Verify all elements are visible
- [ ] Verify touch targets are adequate
- [ ] Verify text is readable

### 12.3 Accessibility
**Test Case:** App is accessible
- [ ] Test with screen reader
- [ ] Verify all buttons have labels
- [ ] Verify color contrast is sufficient
- [ ] Verify touch targets are at least 44x44 points

---

## 13. Data Persistence

### 13.1 Offline Support
**Test Case:** Battles work offline
- [ ] Create battle while online
- [ ] Go offline
- [ ] Verify battle data is cached locally
- [ ] Accept/deny battle while offline
- [ ] Go online
- [ ] Verify changes sync to server

### 13.2 Data Sync
**Test Case:** Data syncs correctly
- [ ] Create battle on Device A
- [ ] Verify battle appears on Device B
- [ ] Accept battle on Device B
- [ ] Verify status updates on Device A
- [ ] Complete battle
- [ ] Verify results sync to both devices

---

## 14. Security & Privacy

### 14.1 Authentication
**Test Case:** Only authenticated users can battle
- [ ] Log out
- [ ] Attempt to access Battles screen
- [ ] Verify redirect to login
- [ ] Log in
- [ ] Verify access is granted

### 14.2 Data Validation
**Test Case:** Invalid data is rejected
- [ ] Attempt to create battle with invalid opponent
- [ ] Attempt to accept battle you didn't receive
- [ ] Attempt to modify battle data
- [ ] Verify all invalid operations are rejected

---

## Test Execution Checklist

### Pre-Testing Setup
- [ ] Clear app data/cache
- [ ] Ensure test accounts are set up
- [ ] Ensure network connection is stable
- [ ] Ensure test devices are charged
- [ ] Review recent code changes

### Test Environment
- [ ] iOS Device: _______________
- [ ] Android Device: _______________
- [ ] App Version: _______________
- [ ] Test Date: _______________
- [ ] Tester: _______________

### Post-Testing
- [ ] Document all bugs found
- [ ] Verify fixes for critical bugs
- [ ] Update test results
- [ ] Create bug reports
- [ ] Update implementation status

---

## Known Issues & Limitations

### Current Limitations
1. Push notifications require backend setup (placeholder implemented)
2. Profile pictures require image upload functionality
3. Event filtering requires event system implementation
4. Real-time battle updates require WebSocket connection

### Future Enhancements
1. Real-time battle status updates
2. Battle chat/messaging
3. Battle replays with ghost overlay
4. Battle statistics dashboard
5. Battle history with filters

---

## Test Results Summary

### Pass Rate: ___ / ___ (___%)

### Critical Bugs: ___
### High Priority Bugs: ___
### Medium Priority Bugs: ___
### Low Priority Bugs: ___

### Notes:
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________








