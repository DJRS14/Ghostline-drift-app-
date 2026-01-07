# Prioritized Fixes - Ghostline Drift App

**Based on:** Testing Status Analysis from PDF document  
**Date:** 2024-01-XX

---

## 🔴 CRITICAL - Fix Immediately

### 1. Camera Recording Not Working
**Status**: ❌ BLOCKING  
**Issue**: Camera fails to start recording with "Camera is not ready yet" error  
**Impact**: Blocks all camera-related features (Scenario 6.1, 6.2)  
**Priority**: P0 - CRITICAL

**Root Cause Analysis**:
- `onCameraReady` callback fires, but `recordAsync` still throws "not ready" error
- Camera needs more time after `onCameraReady` before `recordAsync` can be called
- Current delays (1.5s, 2s) are insufficient
- Need more robust readiness verification

**Proposed Fix**:
1. Increase delays after `onCameraReady` (2s → 3-4s)
2. Add polling mechanism to verify camera is truly ready
3. Verify `recordAsync` method exists and is callable before attempting
4. Add better error handling and retry logic

**Files to Modify**:
- `app/camera.tsx` (lines 574-609, 228-338)

---

## ⚠️ HIGH PRIORITY - Test & Verify

### 2. GHOST Overlay - Solo Runs (Scenario 1.1)
**Status**: ⚠️ Needs Testing  
**Priority**: P1 - HIGH

**Action Items**:
- Test basic GHOST overlay functionality
- Verify up to 3 ghost runs can be selected
- Verify multi-color tracks display correctly
- Verify playback syncs across all runs
- Test edge cases (different durations, no GPS data, etc.)

---

### 3. Battle Mode Complete Flow (Scenario 2.1)
**Status**: ⚠️ Needs Testing  
**Priority**: P1 - HIGH

**Action Items**:
- Test complete battle creation workflow
- Verify opponent receives notification
- Verify battle acceptance flow
- Verify auto-start mode works
- Verify results calculation and display

---

### 4. Tandem Mode Complete Flow (Scenario 3.1)
**Status**: ⚠️ Needs Testing  
**Priority**: P1 - HIGH

**Action Items**:
- Test tandem challenge creation
- Verify position selection (lead/chase)
- Verify grid check-in
- Verify auto-start mode
- Verify results calculation

---

### 5. Team Tandem Complete Flow (Scenario 4.1)
**Status**: ⚠️ Needs Testing  
**Priority**: P1 - HIGH

**Action Items**:
- Test team session creation
- Verify member joining via session ID
- Verify ready status updates
- Verify session start when all ready
- Verify team score calculation

---

### 6. Site Lap Layout Creation (Scenario 5.1)
**Status**: ⚠️ Needs Testing  
**Priority**: P1 - HIGH

**Action Items**:
- Test GPS recording for layout
- Verify interactive map works
- Verify zone marking (grid box, start line, finish line, clips, decel zone)
- Verify layout saving
- Test validation (start/finish required)

---

## 🟡 MEDIUM PRIORITY - UI/UX Fixes

### 7. Friend Request Search Bar Hidden Behind Keyboard
**Status**: ❌ UI Bug  
**Priority**: P2 - MEDIUM

**Issue**: Search bar is hidden behind keyboard in Friends screen  
**Impact**: Users cannot see what they're typing  
**Files to Check**: `app/friends.tsx` or similar

**Proposed Fix**:
- Use `KeyboardAvoidingView` or `ScrollView` with proper keyboard handling
- Adjust layout to ensure search bar is visible when keyboard is open
- Test on both iOS and Android

---

### 8. Leaderboard Features (Scenarios 8.1, 8.2)
**Status**: ⚠️ Needs Testing  
**Priority**: P2 - MEDIUM

**Action Items**:
- Test auto-scroll to user rank
- Test Friends/All filter
- Verify highlighting works
- Test with different leaderboard types

---

### 9. Auto-Start Mode (Scenario 9.1)
**Status**: ⚠️ Needs Testing  
**Priority**: P2 - MEDIUM

**Action Items**:
- Test auto-start with GPS zone detection
- Verify recording starts when entering start zone
- Verify recording stops when exiting finish zone
- Test with layouts that have no zones

---

## 🟢 LOW PRIORITY - Polish & Edge Cases

### 10. Error Recovery Scenarios (Scenarios 10.1, 10.2, 10.3)
**Status**: ⚠️ Needs Testing  
**Priority**: P3 - LOW

**Action Items**:
- Test network error recovery
- Test GPS signal loss during recording
- Test camera failure during recording (depends on #1 fix)

---

### 11. Edge Cases Testing
**Status**: ⚠️ Needs Testing  
**Priority**: P3 - LOW

**Action Items**:
- Test all edge cases listed in test scenarios
- Document any issues found
- Create fixes for edge case failures

---

## Implementation Order

### Week 1: Critical Fixes
1. ✅ Fix Camera Recording (P0)
2. Test camera recording end-to-end
3. Fix Friend Request Search Bar (P2)

### Week 2: Core Feature Testing
4. Test GHOST Overlay - Solo Runs (P1)
5. Test Battle Mode Complete Flow (P1)
6. Test Tandem Mode Complete Flow (P1)

### Week 3: Additional Features
7. Test Team Tandem Complete Flow (P1)
8. Test Site Lap Layout Creation (P1)
9. Test Leaderboard Features (P2)

### Week 4: Polish
10. Test Auto-Start Mode (P2)
11. Test Error Recovery Scenarios (P3)
12. Test Edge Cases (P3)

---

## Success Criteria

### Camera Recording (P0)
- ✅ Camera starts recording successfully
- ✅ Video URI is captured
- ✅ Run data is saved with samples
- ✅ No "Camera is not ready" errors
- ✅ Works consistently across multiple attempts

### Core Features (P1)
- ✅ All test scenarios pass
- ✅ Edge cases handled gracefully
- ✅ No crashes or critical errors
- ✅ User experience is smooth

### UI/UX (P2)
- ✅ All UI elements visible and accessible
- ✅ Keyboard doesn't hide important elements
- ✅ Interactions are intuitive

---

**End of Prioritized Fixes**
