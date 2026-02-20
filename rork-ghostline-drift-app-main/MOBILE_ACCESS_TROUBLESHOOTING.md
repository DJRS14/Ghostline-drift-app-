# Mobile Access Troubleshooting Guide

## Quick Fixes

### 1. Update Package (Fix the Warning)
```bash
npm install --legacy-peer-deps
```

### 2. Use Tunnel Mode (Most Common Solution)
If your phone and computer are on different networks, or if you're having connection issues:

```bash
npm run start-tunnel
```

Or:
```bash
npx expo start --tunnel
```

This uses Expo's tunnel service to connect your phone to your development server, even if they're on different networks.

### 3. Check Network Connection
- **Same WiFi Network**: Your phone and computer must be on the same WiFi network for LAN mode
- **Firewall**: Make sure your firewall isn't blocking the connection
- **Corporate/Public WiFi**: Some networks block device-to-device communication. Use tunnel mode instead.

### 4. Install Expo Go App
Make sure you have the Expo Go app installed:
- **iOS**: [Download from App Store](https://apps.apple.com/app/expo-go/id982107779)
- **Android**: [Download from Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

## Step-by-Step Mobile Access

### Option A: Same WiFi Network (LAN Mode)
1. Make sure your phone and computer are on the same WiFi network
2. Start the dev server:
   ```bash
   npm run start
   ```
3. Open Expo Go app on your phone
4. Scan the QR code shown in the terminal
5. The app should load on your phone

### Option B: Different Networks (Tunnel Mode)
1. Start the dev server with tunnel:
   ```bash
   npm run start-tunnel
   ```
2. Wait for the tunnel URL to appear (may take 30-60 seconds)
3. Open Expo Go app on your phone
4. Scan the QR code shown in the terminal
5. The app should load on your phone

### Option C: Manual Connection
If QR code scanning doesn't work:
1. Start the dev server:
   ```bash
   npm run start
   ```
2. In Expo Go app, tap "Enter URL manually"
3. Enter the URL shown in your terminal (e.g., `exp://192.168.1.100:8081`)

## Common Issues & Solutions

### Issue: "Unable to connect to Metro bundler"
**Solutions:**
- Try tunnel mode: `npm run start-tunnel`
- Check if your firewall is blocking port 8081
- Make sure your phone and computer are on the same network (for LAN mode)
- Restart the dev server: `npx expo start --clear`

### Issue: "Network request failed"
**Solutions:**
- Use tunnel mode instead of LAN mode
- Check your internet connection
- Try restarting the Expo Go app
- Clear Expo Go cache (Settings > Clear Cache)

### Issue: QR Code Not Scanning
**Solutions:**
- Make sure the QR code is fully visible on your screen
- Try increasing terminal font size
- Use manual URL entry in Expo Go app
- Try tunnel mode which provides a different QR code

### Issue: App Loads But Shows Blank Screen
**Solutions:**
- Check the terminal for error messages
- Try reloading: Shake your phone and tap "Reload" in Expo Go
- Clear cache: `npx expo start --clear`
- Check browser console if testing on web first

### Issue: "Expo Go is not installed"
**Solutions:**
- Download Expo Go from App Store (iOS) or Google Play (Android)
- Make sure you're using the correct app (Expo Go, not Expo Dev Tools)

## Network Configuration

### Check Your IP Address
```bash
# Windows
ipconfig

# Mac/Linux
ifconfig
```

Look for your local IP address (usually starts with 192.168.x.x or 10.x.x.x)

### Firewall Settings
If using Windows Firewall:
1. Open Windows Defender Firewall
2. Allow Node.js through firewall
3. Allow Expo through firewall

### Port Forwarding
The default Expo port is 8081. Make sure this port is not blocked.

## Advanced: Custom Development Build

If you need native features that don't work in Expo Go (like background location), you'll need a custom development build:

```bash
# Install EAS CLI
npm install -g eas-cli

# Configure
eas build:configure

# Build for your device
eas build --profile development --platform ios
# or
eas build --profile development --platform android
```

Then install the build on your device and use:
```bash
npx expo start --dev-client
```

## Still Not Working?

1. **Check Expo CLI Version**:
   ```bash
   npx expo --version
   ```

2. **Update Expo CLI**:
   ```bash
   npm install -g expo-cli@latest
   ```

3. **Clear All Caches**:
   ```bash
   npx expo start --clear
   rm -rf node_modules
   npm install --legacy-peer-deps
   ```

4. **Check Expo Status**: Visit [status.expo.dev](https://status.expo.dev) to see if there are any service issues

5. **Try Web First**: Test if the app works on web:
   ```bash
   npm run start-web
   ```
   If web works but mobile doesn't, it's a network/connection issue.

## Testing Checklist

- [ ] Expo Go app is installed on your phone
- [ ] Phone and computer are on same WiFi (for LAN mode) OR using tunnel mode
- [ ] Firewall is not blocking connections
- [ ] Dev server is running (`npm run start` or `npm run start-tunnel`)
- [ ] QR code is visible and scannable
- [ ] No error messages in terminal
- [ ] Expo Go app has necessary permissions (camera for QR code)

## Quick Command Reference

```bash
# Start with tunnel (works across networks)
npm run start-tunnel

# Start on LAN (same network only)
npm run start

# Start on web (for testing)
npm run start-web

# Clear cache and start
npx expo start --clear

# Check Expo version
npx expo --version
```










