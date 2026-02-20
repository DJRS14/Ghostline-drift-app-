# Testing Guide - GHOSTLINE App

## Quick Start Testing

### 1. Start the Development Server
```bash
npx expo start --clear
```

Then:
- Press `w` for web
- Press `a` for Android (requires Android Studio/emulator)
- Press `i` for iOS (requires Xcode/Mac)
- Scan QR code with Expo Go app on your phone

### 2. Test on Mobile Device (Recommended)

**For iOS:**
1. Install Expo Go from App Store
2. Open Expo Go
3. Scan QR code from terminal
4. App will load on your device

**For Android:**
1. Install Expo Go from Google Play
2. Open Expo Go
3. Scan QR code from terminal
4. App will load on your device

**Note:** For full sensor testing (GPS, accelerometer, gyroscope), you MUST use a physical device. Web and emulators have limited sensor support.

---

## Features to Test

### ✅ Completed Features

#### 1. Home Screen
- [ ] Verify 2x3 grid layout displays correctly
- [ ] Check that "Best Score" rotates every 30 seconds
- [ ] Verify "Total Runs" shows actual count from history
- [ ] Confirm Profile icon appears in header (not in grid)
- [ ] Test navigation to each feature card

#### 2. Status Feature
- [ ] Open Status tab from bottom bar
- [ ] Select "Drifting" status
- [ ] Select "Event Selection" status
- [ ] Verify status persists

#### 3. Live Telemetry
- [ ] Open Live Telemetry screen
- [ ] Verify calibration field is minimized
- [ ] Check that no data shows until recording starts
- [ ] Test calibration button
- [ ] Start recording and verify data appears
- [ ] Check GPS track map shows GPS points
- [ ] Stop recording and verify post-recording menu appears
- [ ] Test "Start New Run", "View Run", "Export", and "X" options

#### 4. Drift Scoring
- [ ] Open Drift Scoring screen
- [ ] Verify mode selection modal appears
- [ ] Test back button/X to return home
- [ ] Select Solo mode
- [ ] Verify layout dropdown appears in calibration
- [ ] Select a layout (or create new)
- [ ] Verify auto-start mode activates
- [ ] Check "Mode: SOLO AUTO DETECT" displays
- [ ] Verify start button is hidden in auto-start
- [ ] Test Battle mode
- [ ] Verify layout is required for Battle
- [ ] Check "Mode: BATTLE AUTO DETECT" when layout selected
- [ ] Test Team Tandem button (should show site lap icon)
- [ ] Complete a run and verify post-recording menu

#### 5. Battles Screen
- [ ] Navigate to Battles (from Leaderboards Battle tab or directly)
- [ ] Verify layout selector at top
- [ ] Test filter buttons (All, Friends, Event)
- [ ] Test "Search Drivers to Battle" button
- [ ] Verify search modal opens
- [ ] Test creating a battle
- [ ] Check battle list displays correctly
- [ ] Test accept/deny buttons for pending battles

#### 6. Leaderboards
- [ ] Open Leaderboards screen
- [ ] Verify Global tab works
- [ ] Click Battle tab - should navigate to Battles screen
- [ ] Verify no "Select user to battle" field appears
- [ ] Test Tandem tab

#### 7. Subscription Page
- [ ] Log out and log back in as free user
- [ ] Verify subscription page appears on startup
- [ ] Check no crown icon
- [ ] Verify content fits on screen (no scrolling needed)
- [ ] Test subscription purchase flow

---

## Known Issues / Limitations

### JSX Warnings
- **Status:** Expected in Expo projects
- **Impact:** None - handled by build system
- **Action:** None required

### Missing Features (Not Yet Implemented)
- Site Lap feature (layout creation)
- Complete Battle flow (notifications, results modal)
- Tandem modes
- Run History filters and GHOST overlay
- Profile page enhancements
- Friends system overhaul

### Testing Limitations
- **Web:** Limited sensor support (GPS, accelerometer may not work)
- **Emulator:** Limited sensor support
- **Physical Device:** Full sensor support (recommended for testing)

---

## Common Issues & Solutions

### Issue: "Cannot connect to Metro bundler"
**Solution:** 
- Stop the server (Ctrl+C)
- Run `npx expo start --clear`
- Make sure your phone and computer are on the same network
- Try tunnel mode: `npx expo start --tunnel`

### Issue: "Location permission denied"
**Solution:**
- Go to device Settings
- Find GHOSTLINE app
- Enable Location permissions
- Restart the app

### Issue: "Sensors not available"
**Solution:**
- This is expected on web/emulator
- Use a physical device for full sensor testing

### Issue: "Network request failed"
**Solution:**
- Check internet connection
- Verify Supabase URL and keys are correct
- Check if Supabase project is active

---

## Test Checklist

### Core Functionality
- [ ] App launches without errors
- [ ] Login/Signup works
- [ ] Navigation between screens works
- [ ] Back buttons appear and work
- [ ] Theme switching works (if implemented)

### Telemetry & Recording
- [ ] Calibration works
- [ ] Recording starts/stops correctly
- [ ] Data displays during recording
- [ ] GPS data is captured
- [ ] Runs are saved to history

### UI/UX
- [ ] 2x3 grid layout persists
- [ ] Rotating best score works
- [ ] Status feature accessible
- [ ] Post-recording menus appear
- [ ] Layout dropdowns work
- [ ] Battle screen displays correctly

### Data Persistence
- [ ] Runs save to local storage
- [ ] Runs appear in history
- [ ] Stats update correctly
- [ ] User profile persists

---

## Next Steps After Testing

1. Report any bugs or issues found
2. Note any UI/UX improvements needed
3. Verify all completed features work as expected
4. Continue with remaining phases based on priorities










