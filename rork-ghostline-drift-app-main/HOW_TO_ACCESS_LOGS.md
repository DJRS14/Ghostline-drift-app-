# How to Access Logs for Testing & Debugging

## Quick Access Methods

### 1. **Metro Bundler Console (Easiest - Recommended)**
This is where you run `npm start` or `npx expo start`.

**Steps:**
1. Open your terminal/command prompt
2. Navigate to the project directory
3. Run `npx expo start` (or `npm start`)
4. **All console.log() statements will appear here**
5. Look for messages like:
   - `🛑 Stop button pressed`
   - `✅ Camera recording started`
   - `❌ Failed to save run`
   - Any errors or warnings

**To Share Logs:**
- Copy text from terminal (select and copy)
- Or take a screenshot of the terminal window
- Or redirect output to a file: `npx expo start > logs.txt 2>&1`

---

### 2. **React Native Debugger (For Detailed Debugging)**

**Install:**
```bash
npm install -g react-native-debugger
```

**Steps:**
1. Start your app: `npx expo start`
2. Open React Native Debugger
3. Press `Cmd+D` (iOS) or `Ctrl+M` (Android) on device
4. Select "Debug"
5. Open Chrome DevTools (should open automatically)
6. Go to "Console" tab to see all logs

**To Share:**
- Right-click in console → "Save as..."
- Or take screenshot
- Or copy console output

---

### 3. **Expo Go App Logs (Mobile Testing)**

**For iOS:**
1. Shake device or press `Cmd+Ctrl+Z` in simulator
2. Select "Debug Remote JS"
3. Open Safari → Develop → [Your Device] → JSContext
4. View console logs there

**For Android:**
1. Shake device or press `Cmd+M` (Mac) / `Ctrl+M` (Windows)
2. Select "Debug"
3. Open Chrome → `chrome://inspect`
4. Click "inspect" under your device
5. View console logs

---

### 4. **Device-Specific Logs**

**iOS (Simulator):**
```bash
# View system logs
xcrun simctl spawn booted log stream --level=debug

# Or use Console.app (macOS)
# Open Console.app → Select your device/simulator
```

**Android:**
```bash
# View logcat
adb logcat

# Filter for React Native only
adb logcat | grep ReactNativeJS

# Save to file
adb logcat > android_logs.txt
```

---

### 5. **Browser Console (Web Testing)**

**Steps:**
1. Run `npx expo start --web`
2. Open browser (Chrome/Firefox)
3. Press `F12` or `Right-click → Inspect`
4. Go to "Console" tab
5. All logs appear here

**To Share:**
- Right-click console → "Save as..."
- Or screenshot
- Or copy selected text

---

## Filtering Important Logs

### Look for These Log Prefixes:
- `🛑` - Stop button actions
- `✅` - Success messages
- `❌` - Errors
- `⚠️` - Warnings
- `📊` - Data/statistics
- `💾` - Save operations
- `🎥` - Camera operations
- `🎬` - Video/playback operations

### Common Error Patterns:
- `ERROR` - Critical errors
- `Failed to` - Operation failures
- `Cannot find` - Missing modules/files
- `TypeError` - Type errors
- `Network request failed` - API/network issues

---

## Saving Logs to File

### Method 1: Redirect Terminal Output
```bash
# Windows PowerShell
npx expo start *> logs.txt

# Windows CMD
npx expo start > logs.txt 2>&1

# Mac/Linux
npx expo start > logs.txt 2>&1
```

### Method 2: Use Log File in Code
Add this to your app (temporary, for debugging):
```typescript
// In app/_layout.tsx or similar
if (__DEV__) {
  const originalLog = console.log;
  const originalError = console.error;
  
  console.log = (...args) => {
    originalLog(...args);
    // Log to file (requires file system access)
  };
  
  console.error = (...args) => {
    originalError(...args);
    // Log to file
  };
}
```

---

## Sharing Logs

### Best Practices:
1. **Include Context:**
   - What action you were performing
   - When the error occurred
   - Device/platform (iOS/Android/Web)
   - Steps to reproduce

2. **Filter Relevant Logs:**
   - Include 10-20 lines before the error
   - Include the error message and stack trace
   - Remove sensitive data (tokens, passwords)

3. **Format:**
   ```
   Issue: [Brief description]
   Platform: [iOS/Android/Web]
   Steps: 
   1. [Step 1]
   2. [Step 2]
   3. [Error occurred]
   
   Logs:
   [Paste relevant logs here]
   ```

### Example Log Share:
```
Issue: Stop button not working in camera
Platform: iOS Simulator
Steps:
1. Opened camera screen
2. Pressed calibrate
3. Pressed record
4. Pressed stop
5. Nothing happened

Logs:
🛑 Stop button pressed
✅ Telemetry recording stopped
🛑 Camera recording stop requested
⏳ Waiting for video recording to complete...
❌ Video recording promise not resolved: Timeout
⚠️ No run data to save - samples: 0
```

---

## Quick Commands Reference

```bash
# Start app and save logs
npx expo start > logs.txt 2>&1

# View logs in real-time (Mac/Linux)
tail -f logs.txt

# View last 100 lines
tail -n 100 logs.txt

# Search logs for errors
grep -i error logs.txt

# Android logcat
adb logcat | grep -i "ghostline\|reactnative"

# iOS simulator logs
xcrun simctl spawn booted log stream --predicate 'processImagePath contains "Expo"'
```

---

## Debugging Tips

1. **Enable Verbose Logging:**
   - Add `console.log()` statements in key functions
   - Use emoji prefixes for easy filtering
   - Log state changes and function calls

2. **Use React Native Debugger:**
   - Best for inspecting component state
   - Network request monitoring
   - Redux/state management debugging

3. **Check Multiple Sources:**
   - Metro bundler console (JS logs)
   - Device logs (native errors)
   - Network tab (API failures)

4. **Clear Cache if Issues:**
   ```bash
   npx expo start --clear
   ```

---

## Need Help?

When sharing logs, include:
- ✅ What you were trying to do
- ✅ What happened (or didn't happen)
- ✅ Relevant log output (10-20 lines)
- ✅ Platform (iOS/Android/Web)
- ✅ Device/Simulator info
- ✅ Steps to reproduce

This will help diagnose issues quickly!








