# Quick Test Checklist

## 🚀 Server Started
The development server is running. You should see a QR code in your terminal.

### To Test:
1. **Web:** Press `w` in the terminal
2. **Mobile:** Scan QR code with Expo Go app
3. **Tunnel Mode:** If mobile can't connect, press `s` then `t` for tunnel mode

---

## ✅ Quick Feature Tests

### 1. Home Screen (30 seconds)
- [ ] 2x3 grid of 6 cards visible
- [ ] "Best Score" number changes every 30 seconds
- [ ] "Total Runs" shows a number
- [ ] Profile icon in top-right header
- [ ] Tap a card → navigates correctly

### 2. Status Tab (Bottom Bar)
- [ ] Status tab visible in bottom bar
- [ ] Tap Status → screen opens
- [ ] "Drifting" and "Event Selection" options visible
- [ ] Can select status

### 3. Live Telemetry
- [ ] Tap "Live Telemetry" card
- [ ] Calibration field is small/compact
- [ ] Tap "Calibrate" → button works
- [ ] After calibration, data cards appear
- [ ] GPS track map shows
- [ ] Tap "Start Recording" → data updates
- [ ] Tap "Stop Recording" → menu appears with 4 options

### 4. Drift Scoring
- [ ] Tap "Drift Scoring" card
- [ ] Mode selection modal appears
- [ ] Tap X or back → returns home
- [ ] Select "Solo"
- [ ] Layout dropdown appears in calibration
- [ ] Select layout → auto-start activates
- [ ] "Mode: SOLO AUTO DETECT" appears
- [ ] Start button disappears
- [ ] Select "Battle"
- [ ] Layout required message appears
- [ ] Select layout → "Mode: BATTLE AUTO DETECT" appears

### 5. Battles Screen
- [ ] Go to Leaderboards → Tap "Battle" tab
- [ ] Should navigate to Battles screen
- [ ] Layout selector at top
- [ ] Filter buttons (All, Friends, Event)
- [ ] "Search Drivers to Battle" button at bottom
- [ ] Tap search → modal opens
- [ ] Can search friends

### 6. Leaderboards
- [ ] Battle tab navigates to Battles (no user selection modal)
- [ ] Global and Tandem tabs work

---

## ⚠️ Expected Behavior

### What Should Work:
- ✅ Navigation between screens
- ✅ Back buttons appear
- ✅ Rotating best score (changes every 30s)
- ✅ Layout dropdowns
- ✅ Battle mode layout requirement
- ✅ Post-recording menus
- ✅ Status feature

### What May Not Work Yet:
- ❌ Site Lap (not implemented)
- ❌ Layout creation (needs Site Lap)
- ❌ Push notifications
- ❌ Battle results modal
- ❌ Full friends system

---

## 🐛 If You Find Issues

1. **Note the screen/feature**
2. **Describe what happened**
3. **What you expected to happen**
4. **Any error messages**

The JSX warnings in the terminal are normal and won't affect functionality.

---

## 📱 Testing on Physical Device

**For full sensor testing:**
1. Install Expo Go on your phone
2. Make sure phone and computer are on same WiFi
3. Scan QR code from terminal
4. Grant location permissions when prompted
5. Test telemetry recording

**If connection fails:**
- Try tunnel mode: Press `s` then `t` in terminal
- Or use: `npx expo start --tunnel`

