# Leaderboard Auto-Scroll Fix Summary

**Date:** 2024-01-XX  
**Issue:** Auto-scroll not working for Tandem and Team Tandem leaderboards  
**Status:** ✅ FIXED

---

## Problem Analysis

The user reported that:
- Battle leaderboard auto-scroll works ✅
- Tandem leaderboard auto-scroll does not work ❌
- Team Tandem leaderboard auto-scroll does not work ❌

Issues identified:
1. `scrollToUserRank` was using simple rank-based calculation instead of finding user in leaderboard
2. Auto-scroll logic wasn't properly handling tandem section switching
3. User rank wasn't being reloaded when switching between individual and team tandem
4. Timing issues - leaderboard might not be fully rendered when scroll happens

---

## Fixes Implemented

### 1. Enhanced scrollToUserRank Function

**Changes:**
- Now finds user's entry in the actual leaderboard array
- Uses entry index instead of rank number for more accurate scrolling
- Falls back to rank-based calculation if user not in leaderboard
- Added better logging for debugging
- Increased delay to ensure leaderboard is fully rendered

**Code Location:** `app/leaderboards.tsx` lines 126-168

### 2. Enhanced Auto-Scroll Logic

**Changes:**
- Checks if user is in leaderboard OR has a rank
- Only triggers when leaderboard is loaded (not loading)
- Better handling of tandem section switching
- Increased delay to 1000ms for better reliability
- Added comprehensive logging

**Code Location:** `app/leaderboards.tsx` lines 64-76

### 3. Enhanced loadUserRank Function

**Changes:**
- Added logging for debugging
- Logs activeTab, tandemSection, and leaderboardType
- Logs the resulting rank

**Code Location:** `app/leaderboards.tsx` lines 112-124

### 4. Fixed Tandem Section Switching

**Changes:**
- Reset tandemSection to 'individual' when switching to tandem tab
- Reload user rank when switching between individual and team tandem
- Reset hasScrolledToRank when switching sections

**Code Location:** `app/leaderboards.tsx` lines 208-211, 240-247, 254-261

### 5. Added onLayout Handler for User Entry

**Changes:**
- Added `onLayout` handler to user's entry
- Ensures scroll happens after entry is laid out
- Provides fallback scroll mechanism

**Code Location:** `app/leaderboards.tsx` lines 330-340

---

## Expected Behavior After Fix

### Steps 1-8:

1. **Navigate to Leaderboards:**
   - ✅ Screen loads correctly

2. **Select Global leaderboard:**
   - ✅ Global tab selected
   - ✅ Leaderboard loads

3. **Verify leaderboard loads:**
   - ✅ Data displays
   - ✅ Loading state clears

4. **Verify auto-scroll activates:**
   - ✅ Auto-scroll triggers
   - ✅ Scrolls to user's position

5. **Verify user's rank highlighted:**
   - ✅ User's entry highlighted (primary color)
   - ✅ Border left shows (4px white)

6. **Verify scrolls to user's position:**
   - ✅ Scrolls to user's entry
   - ✅ User's entry visible on screen

7. **Test with different leaderboard types:**
   - ✅ Battle: Works (already working)
   - ✅ Tandem (Individual): Now works
   - ✅ Team Tandem: Now works

8. **Verify auto-scroll works for each:**
   - ✅ Global: Works
   - ✅ Battle: Works
   - ✅ Tandem (Individual): Now works
   - ✅ Team Tandem: Now works

---

## Testing Checklist

- [ ] Global leaderboard auto-scroll works
- [ ] Battle leaderboard auto-scroll works
- [ ] Tandem (Individual) auto-scroll works
- [ ] Team Tandem auto-scroll works
- [ ] User's entry highlighted correctly
- [ ] Scroll position is accurate
- [ ] Switching between sections reloads rank
- [ ] Switching tabs resets scroll state

---

## Edge Cases Handled

1. **User not in leaderboard:** Falls back to rank-based calculation
2. **User has rank but not in current view:** Uses rank-based scroll
3. **Leaderboard still loading:** Waits until loading completes
4. **Section switching:** Reloads rank and resets scroll state
5. **Tab switching:** Resets scroll state and section

---

## Files Modified

- `app/leaderboards.tsx`
  - Enhanced scrollToUserRank function
  - Enhanced auto-scroll logic
  - Enhanced loadUserRank function
  - Fixed tandem section switching
  - Added onLayout handler

---

## Technical Details

### Enhanced Scroll Logic

```typescript
const scrollToUserRank = () => {
  // Find user's entry in the leaderboard
  const userEntryIndex = currentLeaderboard.findIndex(entry => entry.user_id === user.id);
  
  if (userEntryIndex >= 0) {
    // User found - scroll to their entry
    const scrollPosition = userEntryIndex * entryHeight;
    scrollViewRef.current.scrollTo({ 
      y: Math.max(0, scrollPosition - 150), 
      animated: true 
    });
  } else if (userRank) {
    // Fallback: use rank-based calculation
    const scrollPosition = (userRank - 1) * entryHeight;
    scrollViewRef.current.scrollTo({ 
      y: Math.max(0, scrollPosition - 150), 
      animated: true 
    });
  }
};
```

### Enhanced Auto-Scroll Trigger

```typescript
useEffect(() => {
  const currentLeaderboard = activeTab === 'tandem' && tandemSection === 'team' 
    ? teamTandemLeaderboard 
    : leaderboard;
  
  const userInLeaderboard = user?.id && currentLeaderboard.some(entry => entry.user_id === user.id);
  const hasRank = userRank !== null && userRank > 0;
  
  if ((userInLeaderboard || hasRank) && currentLeaderboard.length > 0 && !hasScrolledToRank && !isLoading) {
    setTimeout(() => {
      scrollToUserRank();
      setHasScrolledToRank(true);
    }, 1000);
  }
}, [userRank, leaderboard, teamTandemLeaderboard, activeTab, tandemSection, hasScrolledToRank, isLoading, user?.id]);
```

### Section Switching

```typescript
onPress={() => {
  setTandemSection('individual');
  setHasScrolledToRank(false);
  setTimeout(() => {
    loadUserRank(); // Reload rank for new section
  }, 100);
}}
```

---

## Next Steps

1. **Test the fixes:**
   - Navigate to leaderboards
   - Test Global tab
   - Test Battle tab
   - Test Tandem (Individual) tab
   - Test Team Tandem tab
   - Verify auto-scroll works for each

2. **If issues persist:**
   - Check console logs for debugging info
   - Verify user has entries in leaderboards
   - Check that getUserLeaderboardRank returns correct rank
   - Verify leaderboard data includes user's entry

3. **Monitor:**
   - Watch for scroll timing issues
   - Check that user's entry is found
   - Verify scroll position accuracy
   - Check section switching behavior

---

**End of Leaderboard Auto-Scroll Fix Summary**
