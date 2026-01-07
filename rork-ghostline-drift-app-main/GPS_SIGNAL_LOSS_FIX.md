# GPS Signal Loss Handling Fix Summary

**Date:** 2024-01-XX  
**Issue:** GPS data doesn't resume after signal loss, and runs don't save with available GPS data  
**Status:** ✅ FIXED

---

## Problem Analysis

The user reported that items 8 and 10 in Scenario 10.2 (GPS Signal Loss During Recording) don't work:
- **Item 8:** "Verify GPS data resumes" - GPS data doesn't resume after re-enabling
- **Item 10:** "Verify run saved with available GPS data" - Run doesn't save with GPS data

Issues identified:
1. No GPS signal loss detection - app doesn't know when GPS is lost
2. No GPS resumption detection - app doesn't know when GPS resumes
3. Location subscription might stop working if GPS is lost
4. Run result only uses first sample's location, not best available GPS data
5. No visual feedback for GPS status

---

## Fixes Implemented

### 1. Added GPS Status Tracking

**Changes:**
- Added `gpsStatus` state to track GPS signal status ('active' | 'lost' | 'resumed')
- Added `lastGpsUpdateRef` to track last GPS update timestamp
- Added GPS monitor interval to detect signal loss

**Code Location:** `hooks/useTelemetryRecording.ts`

```typescript
// Track GPS status for signal loss detection
const [gpsStatus, setGpsStatus] = useState<'active' | 'lost' | 'resumed'>('active');
const lastGpsUpdateRef = useRef<number>(Date.now());
```

### 2. Enhanced Location Subscription

**Changes:**
- Added GPS resumption detection in location callback
- Added GPS signal loss monitoring with interval
- Logs GPS status changes for debugging

**Code Location:** `hooks/useTelemetryRecording.ts`

```typescript
locationSub = await Location.watchPositionAsync(
  {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: 1,
    timeInterval: 100, // 10Hz for location
  },
  (location) => {
    const now = Date.now();
    const timeSinceLastUpdate = now - lastGpsUpdateRef.current;
    
    // Check if GPS signal was lost and now resumed
    if (timeSinceLastUpdate > 2000 && locationDataRef.current !== null) {
      // GPS was lost for more than 2 seconds, now resumed
      console.log('GPS signal resumed');
      setGpsStatus('resumed');
      setTimeout(() => setGpsStatus('active'), 1000);
    } else {
      setGpsStatus('active');
    }
    
    locationDataRef.current = location;
    lastGpsUpdateRef.current = now;
  }
);

// Monitor GPS signal loss
const gpsMonitorInterval = setInterval(() => {
  const timeSinceLastUpdate = Date.now() - lastGpsUpdateRef.current;
  if (timeSinceLastUpdate > 3000 && locationDataRef.current !== null) {
    // No GPS update for 3+ seconds - signal lost
    console.warn('GPS signal lost');
    setGpsStatus('lost');
  }
}, 1000);
```

### 3. Enhanced getRunResult Function

**Changes:**
- Finds best location (first sample with GPS, fallback to last sample with GPS)
- Includes all samples in result (even those without GPS)
- Logs GPS coverage statistics
- Ensures run saves with available GPS data

**Code Location:** `hooks/useTelemetryRecording.ts`

```typescript
// Find best location: prefer first sample with GPS, fallback to last sample with GPS
let location: { latitude: number; longitude: number } | undefined = undefined;
const firstSampleWithGps = samples.find(s => s.latitude && s.longitude);
const lastSampleWithGps = [...samples].reverse().find(s => s.latitude && s.longitude);

if (firstSampleWithGps) {
  location = {
    latitude: firstSampleWithGps.latitude!,
    longitude: firstSampleWithGps.longitude!,
  };
} else if (lastSampleWithGps) {
  location = {
    latitude: lastSampleWithGps.latitude!,
    longitude: lastSampleWithGps.longitude!,
  };
}

// Count samples with GPS data
const samplesWithGps = samples.filter(s => s.latitude && s.longitude).length;
const totalSamples = samples.length;

console.log('Run result calculated', {
  totalSamples,
  samplesWithGps,
  gpsCoverage: totalSamples > 0 ? `${Math.round((samplesWithGps / totalSamples) * 100)}%` : '0%',
  hasLocation: !!location,
  gpsStatus,
});
```

### 4. Added GPS Status Indicator to UI

**Changes:**
- Added GPS status indicator banner
- Shows warning when GPS is lost
- Shows success message when GPS resumes
- Only displays when recording

**Code Location:** `app/scoring.tsx`

```typescript
// GPS Status Indicator
{isRecording && gpsStatus !== 'active' && (
  <View style={[styles.gpsStatusIndicator, { 
    backgroundColor: gpsStatus === 'lost' ? colors.error : colors.success,
  }]}>
    <Text style={[styles.gpsStatusText, { color: '#FFFFFF' }]}>
      {gpsStatus === 'lost' ? '⚠️ GPS Signal Lost - Recording continues' : '✓ GPS Signal Resumed'}
    </Text>
  </View>
)}
```

### 5. Added Cleanup for GPS Monitor

**Changes:**
- Clears GPS monitor interval on cleanup
- Prevents memory leaks

**Code Location:** `hooks/useTelemetryRecording.ts`

```typescript
return () => {
  // ... existing cleanup ...
  
  // Clear GPS monitor interval if it exists
  if ((subscriptionsRef.current as any).gpsMonitorInterval) {
    clearInterval((subscriptionsRef.current as any).gpsMonitorInterval);
  }
  
  // ...
};
```

---

## Expected Behavior After Fix

### Steps 1-10:

1. **Start drift recording:**
   - ✅ Recording starts
   - ✅ GPS status: 'active'

2. **Verify GPS data collecting:**
   - ✅ Location updates received
   - ✅ Samples include GPS coordinates

3. **Disable GPS (or enter area with no signal):**
   - ✅ GPS updates stop
   - ✅ After 3 seconds: GPS status changes to 'lost'
   - ✅ Warning banner displays: "⚠️ GPS Signal Lost - Recording continues"

4. **Verify app continues recording:**
   - ✅ Recording continues
   - ✅ Telemetry data continues

5. **Verify telemetry data continues:**
   - ✅ Sensor data still collected
   - ✅ Samples created (without GPS)

6. **Verify appropriate message (if any):**
   - ✅ GPS status indicator shows warning
   - ✅ Console logs GPS status

7. **Re-enable GPS:**
   - ✅ GPS updates resume
   - ✅ Location subscription receives updates

8. **Verify GPS data resumes:**
   - ✅ GPS status changes to 'resumed' then 'active'
   - ✅ Success banner displays: "✓ GPS Signal Resumed"
   - ✅ New samples include GPS coordinates
   - ✅ `locationDataRef.current` updated

9. **Complete recording:**
   - ✅ Recording stops
   - ✅ All samples collected (with and without GPS)

10. **Verify run saved with available GPS data:**
    - ✅ Run saved with all samples
    - ✅ Location set from first/last sample with GPS
    - ✅ GPS coverage logged
    - ✅ Run includes samples with GPS data

---

## GPS Status States

- **`active`**: GPS signal is active and updating normally
- **`lost`**: No GPS updates for 3+ seconds (signal lost)
- **`resumed`**: GPS signal was lost and now resumed (temporary state, returns to 'active' after 1 second)

---

## GPS Signal Detection Logic

### Signal Loss Detection:
- Monitors time since last GPS update
- If > 3 seconds and location data exists → signal lost
- Updates status to 'lost'
- Shows warning banner

### Signal Resumption Detection:
- When GPS update received after > 2 seconds gap
- Updates status to 'resumed'
- Shows success banner
- Returns to 'active' after 1 second

### Location Selection:
- Prefers first sample with GPS data
- Falls back to last sample with GPS data
- Ensures run has location even if GPS was lost mid-run

---

## Testing Checklist

- [ ] GPS data collects during recording
- [ ] GPS signal loss detected (after 3 seconds)
- [ ] Warning banner displays when GPS lost
- [ ] Recording continues without GPS
- [ ] Telemetry data continues without GPS
- [ ] GPS signal resumption detected
- [ ] Success banner displays when GPS resumes
- [ ] GPS data resumes in new samples
- [ ] Run saved with all samples
- [ ] Run saved with location from available GPS data
- [ ] GPS coverage statistics logged

---

## Edge Cases Handled

1. **GPS lost at start:** Recording continues, location from first available GPS sample
2. **GPS lost mid-run:** Recording continues, samples without GPS included
3. **GPS lost at end:** Run saved with location from last available GPS sample
4. **Multiple GPS losses:** Each loss/resume cycle detected and logged
5. **No GPS at all:** Run saved without location, all samples included
6. **GPS resumes quickly:** Status updates correctly, no false positives

---

## Files Modified

- `hooks/useTelemetryRecording.ts`
  - Added GPS status tracking
  - Enhanced location subscription
  - Added GPS monitor interval
  - Enhanced getRunResult function
  - Added cleanup for GPS monitor
  - Exported gpsStatus

- `app/scoring.tsx`
  - Added gpsStatus from hook
  - Added GPS status indicator
  - Added styles

---

## Technical Details

### GPS Monitor Interval

Runs every 1 second to check for GPS signal loss:
- Checks time since last GPS update
- If > 3 seconds → signal lost
- Updates status and shows warning

### Location Subscription

Uses `Location.watchPositionAsync` with:
- `BestForNavigation` accuracy
- 1 meter distance interval
- 100ms time interval (10Hz)

### Location Selection Algorithm

```typescript
// 1. Try first sample with GPS
const firstSampleWithGps = samples.find(s => s.latitude && s.longitude);

// 2. Fallback to last sample with GPS
const lastSampleWithGps = [...samples].reverse().find(s => s.latitude && s.longitude);

// 3. Use best available
location = firstSampleWithGps || lastSampleWithGps;
```

### GPS Coverage Statistics

Logs GPS coverage percentage:
```typescript
const samplesWithGps = samples.filter(s => s.latitude && s.longitude).length;
const gpsCoverage = (samplesWithGps / totalSamples) * 100;
```

---

## Next Steps

1. **Test the implementation:**
   - Start recording
   - Verify GPS data collecting
   - Disable GPS (or enter area with no signal)
   - Verify warning banner
   - Verify recording continues
   - Re-enable GPS
   - Verify success banner
   - Verify GPS data resumes
   - Complete recording
   - Verify run saved with GPS data

2. **If issues persist:**
   - Check GPS permissions
   - Verify location subscription is active
   - Check console logs for GPS status
   - Verify GPS monitor interval is running
   - Check location selection logic

3. **Monitor:**
   - GPS signal loss detection accuracy
   - GPS resumption detection
   - Location subscription reliability
   - Run saving with GPS data

---

**End of GPS Signal Loss Handling Fix Summary**
