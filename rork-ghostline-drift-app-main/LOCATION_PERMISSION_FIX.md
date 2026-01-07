# Location Permission Fix

## Issue
The app was calling `Location.watchPositionAsync()` without first checking if location permissions were granted, causing errors in Expo Go.

## Error Message
```
ERROR [Error: Uncaught (in promise, id: 0) Error: Calling the 'watchPositionImplAsync' function has failed
→ Caused by: Location permission is required to do this operation]
```

## Fixes Applied

### 1. **Hook: `useTelemetryRecording.ts`**
- ✅ Added proper permission request on mount
- ✅ Check permissions before calling `watchPositionAsync()`
- ✅ Gracefully handle permission denial (app continues without location)
- ✅ Proper cleanup of location subscriptions
- ✅ Fixed `Accelerometer.getData()` issue (doesn't exist in expo-sensors)

### 2. **Screen: `app/telemetry.tsx`**
- ✅ Added permission check before watching position
- ✅ Request permissions on component mount
- ✅ Proper error handling for location setup
- ✅ Cleanup location subscription on unmount

## Changes Made

### Permission Request Flow
1. **On Mount**: Request location permissions
2. **Before Watching**: Check if permission is granted
3. **If Granted**: Start watching position
4. **If Denied**: Log warning and continue without location tracking
5. **On Error**: Catch and log error, continue without location

### Code Pattern
```typescript
// Request permissions
const { status } = await Location.requestForegroundPermissionsAsync();

// Check before using
const { status } = await Location.getForegroundPermissionsAsync();
if (status !== 'granted') {
  console.warn('Location permission not granted');
  return; // Skip location tracking
}

// Only then watch position
const locationSub = await Location.watchPositionAsync(options, callback);
```

## Testing

After this fix:
1. ✅ App should load without location permission errors
2. ✅ User will be prompted for location permission
3. ✅ If denied, app continues without location tracking
4. ✅ If granted, location tracking works properly
5. ✅ No crashes or unhandled promise rejections

## User Experience

- **First Launch**: User sees permission prompt
- **Permission Granted**: Location tracking works immediately
- **Permission Denied**: App continues to work, but without GPS data
- **No Errors**: App no longer crashes due to permission issues

## Next Steps

If users deny permission, consider:
1. Showing a message explaining why location is needed
2. Providing a button to open settings to enable permission
3. Making location features optional/graceful degradation










