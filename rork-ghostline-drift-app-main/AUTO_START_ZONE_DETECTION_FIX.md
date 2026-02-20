# Auto-Start Mode with GPS Zone Detection Fix Summary

**Date:** 2024-01-XX  
**Issue:** Auto-start mode with GPS zone detection was not able to be tested  
**Status:** ✅ IMPLEMENTED

---

## Problem Analysis

The user reported that auto-start mode with GPS zone detection functionality was not able to be tested. The feature needed:
1. GPS zone detection for start and finish zones
2. Auto-start when entering start zone
3. Auto-stop when exiting finish zone
4. Visual "AUTO START" indicator
5. Zone status display (approaching, in zone, etc.)

---

## Implementation Details

### 1. Enhanced Zone Detection in driftDetection.ts

**Changes:**
- Exported `isInZone` function for use in UI components
- Updated `shouldEndRun` to accept `trackConfig` parameter
- Added GPS-based finish zone detection to `shouldEndRun`

**Code Location:** `utils/driftDetection.ts`

```typescript
// Exported isInZone function
export function isInZone(
  point: { lat: number; lon: number },
  zone: { type: 'polygon' | 'circle'; center?: { lat: number; lon: number }; radius?: number; polygon?: Array<{ lat: number; lon: number }> }
): boolean {
  // Haversine formula for distance calculation
  // Returns true if point is within zone radius
}

// Updated shouldEndRun to check finish zone
export function shouldEndRun(
  sample: TelemetrySample,
  detectionState: RunDetectionState,
  dt: number,
  trackConfig?: { endZone: { ... } }
): boolean {
  // GPS-based end zone detection
  if (trackConfig && sample.latitude && sample.longitude) {
    const point = { lat: sample.latitude, lon: sample.longitude };
    if (isInZone(point, trackConfig.endZone)) {
      return true; // In finish zone - end the run
    }
  }
  // ... existing drift-based detection
}
```

### 2. Enhanced useTelemetryRecording Hook

**Changes:**
- Added `zoneStatus` state to track current zone status
- Added zone monitoring logic in `processSensorUpdate`
- Exported `zoneStatus` in return value
- Updated `shouldEndRun` call to pass `trackConfig`

**Code Location:** `hooks/useTelemetryRecording.ts`

```typescript
// Added zone status state
const [zoneStatus, setZoneStatus] = useState<'none' | 'approaching_start' | 'in_start' | 'in_finish'>('none');

// Zone monitoring in processSensorUpdate
if (recordingMode === 'auto' && trackConfig && sample.latitude && sample.longitude) {
  const point = { lat: sample.latitude, lon: sample.longitude };
  const inStartZone = isInZone(point, trackConfig.startZone);
  const inFinishZone = isInZone(point, trackConfig.endZone);
  
  if (runState === RunState.RUNNING && inFinishZone) {
    setZoneStatus('in_finish');
  } else if (runState === RunState.ARMED && inStartZone) {
    setZoneStatus('in_start');
  } else if (runState === RunState.ARMED && !inStartZone) {
    // Check distance for "approaching" status
    // Within 2x radius = approaching
  }
}

// Updated shouldEndRun call
if (shouldEndRun(sample, detectionStateRef.current, dt, trackConfig)) {
  setRunState(RunState.SUMMARY);
  stopRecording();
}

// Exported zoneStatus
return {
  // ... other values
  zoneStatus,
  // ...
};
```

### 3. Enhanced Scoring Screen UI

**Changes:**
- Added `zoneStatus` from `useTelemetryRecording` hook
- Added "AUTO START" indicator banner
- Added zone status text display
- Added styles for auto-start indicator

**Code Location:** `app/scoring.tsx`

```typescript
// Added zoneStatus to hook destructuring
const {
  // ... other values
  zoneStatus,
  // ...
} = useTelemetryRecording(scoringMode, recordingMode, selectedLayout?.trackConfig);

// AUTO START Indicator
{recordingMode === 'auto' && selectedLayout && (
  <View style={[styles.autoStartIndicator, { backgroundColor: colors.primary }]}>
    <Text style={[styles.autoStartText, { color: '#FFFFFF' }]}>
      AUTO START
    </Text>
    {zoneStatus === 'approaching_start' && (
      <Text style={[styles.zoneStatusText, { color: '#FFFFFF' }]}>
        Approaching start zone...
      </Text>
    )}
    {zoneStatus === 'in_start' && (
      <Text style={[styles.zoneStatusText, { color: '#FFFFFF' }]}>
        In start zone - Ready to start
      </Text>
    )}
    {zoneStatus === 'in_finish' && (
      <Text style={[styles.zoneStatusText, { color: '#FFFFFF' }]}>
        In finish zone
      </Text>
    )}
  </View>
)}
```

### 4. Added Styles

**Code Location:** `app/scoring.tsx` styles

```typescript
autoStartIndicator: {
  padding: 12,
  borderRadius: 8,
  alignItems: 'center',
  justifyContent: 'center',
},
autoStartText: {
  textAlign: 'center',
},
zoneStatusText: {
  textAlign: 'center',
  opacity: 0.9,
},
```

---

## Expected Behavior After Fix

### Steps 1-15:

1. **Navigate to Drift Scoring:**
   - ✅ Screen loads correctly

2. **Select Solo mode:**
   - ✅ Solo mode selected

3. **Select a layout with defined start zone:**
   - ✅ Layout selected
   - ✅ Auto-start mode enabled

4. **Verify auto-start mode enabled:**
   - ✅ "Auto-start: Enabled ✓" displayed
   - ✅ "AUTO START" indicator banner displayed

5. **Verify "AUTO START" indicator:**
   - ✅ Banner visible with primary color
   - ✅ "AUTO START" text displayed

6. **Calibrate device:**
   - ✅ Calibration completes

7. **Start recording (manual start for testing):**
   - ✅ Recording starts
   - ✅ State changes to ARMED

8. **Drive toward start zone:**
   - ✅ GPS tracking active
   - ✅ Zone status updates

9. **Verify GPS tracking active:**
   - ✅ Location data collected
   - ✅ Telemetry updates

10. **Enter start zone:**
    - ✅ Zone status changes to "in_start"
    - ✅ "In start zone - Ready to start" displayed

11. **Verify recording auto-starts:**
    - ✅ When in start zone with minimum speed/angle
    - ✅ State changes to RUNNING
    - ✅ Samples start collecting

12. **Complete run:**
    - ✅ Run continues while in RUNNING state

13. **Exit finish zone:**
    - ✅ Zone status changes to "in_finish"
    - ✅ "In finish zone" displayed

14. **Verify recording auto-stops:**
    - ✅ When entering finish zone
    - ✅ State changes to SUMMARY
    - ✅ Recording stops

15. **Verify run saved with layout data:**
    - ✅ Run saved with layout ID
    - ✅ Track config included

---

## Zone Status States

- **`none`**: Not in any zone (default)
- **`approaching_start`**: Within 2x start zone radius (approaching)
- **`in_start`**: Within start zone (ready to start)
- **`in_finish`**: Within finish zone (run will end)

---

## Auto-Start Logic

### Start Detection:
1. User must be in ARMED state
2. GPS position must be within start zone
3. Minimum speed and drift angle required
4. When all conditions met, run starts automatically

### End Detection:
1. User must be in RUNNING state
2. GPS position enters finish zone
3. Run ends automatically
4. Falls back to drift-based detection if no finish zone

---

## Testing Checklist

- [ ] Auto-start mode enables when layout selected
- [ ] "AUTO START" indicator displays
- [ ] Zone status updates when approaching start zone
- [ ] Zone status updates when in start zone
- [ ] Recording auto-starts when entering start zone with speed/angle
- [ ] Zone status updates when in finish zone
- [ ] Recording auto-stops when entering finish zone
- [ ] Run saved with layout data
- [ ] GPS tracking works correctly
- [ ] Zone detection works for circle zones
- [ ] Zone detection works for polygon zones (if implemented)

---

## Edge Cases Handled

1. **No GPS data:** Zone status remains 'none'
2. **No layout selected:** Auto-start indicator hidden
3. **Manual mode:** Zone status not monitored
4. **No finish zone:** Falls back to drift-based end detection
5. **Zone detection accuracy:** Uses Haversine formula for distance calculation
6. **Approaching detection:** Within 2x radius shows "approaching" status

---

## Files Modified

- `utils/driftDetection.ts`
  - Exported `isInZone` function
  - Updated `shouldEndRun` to accept `trackConfig`
  - Added GPS-based finish zone detection

- `hooks/useTelemetryRecording.ts`
  - Added `zoneStatus` state
  - Added zone monitoring logic
  - Updated `shouldEndRun` call
  - Exported `zoneStatus`

- `app/scoring.tsx`
  - Added `zoneStatus` from hook
  - Added AUTO START indicator
  - Added zone status display
  - Added styles

---

## Technical Details

### Zone Detection Algorithm

Uses Haversine formula to calculate distance between GPS point and zone center:

```typescript
const R = 6371000; // Earth radius in meters
const dLat = (point.lat - zone.center.lat) * Math.PI / 180;
const dLon = (point.lon - zone.center.lon) * Math.PI / 180;
const a = 
  Math.sin(dLat / 2) * Math.sin(dLat / 2) +
  Math.cos(zone.center.lat * Math.PI / 180) * Math.cos(point.lat * Math.PI / 180) *
  Math.sin(dLon / 2) * Math.sin(dLon / 2);
const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
const distance = R * c;
return distance <= zone.radius;
```

### Zone Status Updates

Zone status is updated in real-time during sensor processing:
- Checks GPS position against start/finish zones
- Updates status based on current run state
- Provides visual feedback to user

---

## Next Steps

1. **Test the implementation:**
   - Navigate to Drift Scoring
   - Select Solo mode
   - Select a layout with start/finish zones
   - Verify AUTO START indicator
   - Calibrate device
   - Start recording manually
   - Drive toward start zone
   - Verify auto-start when entering zone
   - Verify auto-stop when entering finish zone

2. **If issues persist:**
   - Check GPS permissions
   - Verify layout has start/finish zones defined
   - Check console logs for zone detection
   - Verify zone radius is appropriate
   - Test with different zone sizes

3. **Monitor:**
   - Zone detection accuracy
   - Auto-start/stop timing
   - GPS data quality
   - Zone status updates

---

**End of Auto-Start Zone Detection Fix Summary**
