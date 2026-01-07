# Phased Implementation Plan - 50+ Changes

## Overview
This document organizes all requested changes into logical phases, prioritizing by user impact, dependencies, and implementation complexity.

---

## Phase 1: Foundation & UI Polish ✅ COMPLETE
**Goal:** Improve core user experience and visual consistency
**Estimated Time:** 2-3 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Document offline mode features
- [x] Replace "Forza-Style" with "Video Game Style" throughout app
- [x] Remove crown icon from subscription page
- [x] Update subscription page layout (fit on screen, no scrolling)
- [x] Subscription page shows on startup for free users only
- [x] Implement rotating best score on home screen (30-second rotation)
- [x] Add status feature to bottom bar with slide-up menu
- [x] Update home screen total runs to pull from run history (using getRunStats())
- [x] Headers are clean (no "(Tabs)" text - verified)
- [x] Ensure 2x3 grid layout persists on home screen (CARD_WIDTH calculation implemented)

**Dependencies:** None
**Impact:** High - Core user experience improvements

---

## Phase 2: Home Screen Enhancements
**Goal:** Make home screen more informative and dynamic
**Estimated Time:** 3-4 hours
**Status:** Not Started

### Tasks
- [ ] Implement rotating best score variants:
  - Best solo score
  - Number of battle wins
  - Number of tandem wins
  - Highest team tandem score
  - Longest drift in seconds
  - Highest speed recorded
  - Highest angle recorded
  - Global leaderboard rank
  - Battle leaderboard rank
  - Tandem leaderboard rank
  - Team tandem leaderboard rank
- [ ] Rotate every 30 seconds
- [ ] Select random variant on app open
- [ ] Update getRunStats() to include all new metrics
- [ ] Replace Profile card with Friends card on home screen

**Dependencies:** Phase 1 (rotating score foundation)
**Impact:** High - Makes home screen more engaging

---

## Phase 3: Status Feature ✅ COMPLETE
**Goal:** Add user status and event selection
**Estimated Time:** 2-3 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Add status button to bottom tab bar
- [x] Create slide-up modal for status selection
- [x] Implement "Idle" status option
- [x] Implement "Available" status option
- [x] Implement "Drifting" status option
- [x] Implement "Event Selection" status option
- [x] Add status indicator dot in tab bar icon
- [x] Store selected status in user profile/context
- [x] Add refreshUser() function to AuthContext
- [x] Update validation to include 'available' status

**Dependencies:** None
**Impact:** Medium - Social/event features

---

## Phase 4: Live Telemetry Updates ✅ COMPLETE
**Goal:** Improve telemetry screen UX and add GPS tracking
**Estimated Time:** 4-5 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Ensure no data captured until recording starts
- [x] Minimize calibration required field size
- [x] Fit all content on one screen (no scrolling)
- [x] Add GPS track map showing GPS data of the run
- [x] Implement post-recording menu:
  - Start a new run
  - View run (navigates to run detail)
  - Export run (share)
  - X button (top right) to exit

**Dependencies:** None
**Impact:** High - Core feature improvement

---

## Phase 5: Drift Scoring Overhaul ✅ COMPLETE
**Goal:** Add layout system and auto-start functionality
**Estimated Time:** 6-8 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Replace "Forza-Style" with "Video Game Style" in scoring screen (already done)
- [x] Add back button or X to return to home page (header back button works)
- [x] Reduce Team Tandem size, add site lap icon to the right (Site Lap icon added)
- [x] Reduce calibration field size (made more compact)
- [x] Add layout dropdown in calibration field (implemented)
- [x] Implement layout search/create functionality (implemented)
- [x] Auto-switch to "auto start" when layout is selected (implemented)
- [x] Show "Mode: SOLO Auto Detect" when in auto-start (implemented)
- [x] Remove start button when in auto-start mode (implemented)
- [x] Implement post-recording menu (same as Live Telemetry) (enhanced)
- [x] Save layouts under current event (implemented)

**Dependencies:** Phase 11 (Site Lap feature for layout creation) ✅
**Impact:** High - Core scoring feature enhancement

---

## Phase 6: Battle Mode Overhaul ✅ COMPLETE
**Goal:** Complete battle system with layout selection and friend search
**Estimated Time:** 8-10 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Require layout selection for battle mode (implemented)
- [x] Require auto-start mode for battle (enforced when layout selected)
- [x] Add layout search/create in battle screen (implemented)
- [x] Implement "Search Drivers to Battle" functionality (implemented)
- [x] Create expandable search field with friend list (implemented)
- [x] Add filter icons (friends, event drivers) (Users and MapPin icons added)
- [x] Show online status and event matching (online indicator and event badge)
- [x] Implement friend request system (already implemented)
- [x] Add "One and Done" vs "Best of 3" selection (implemented)
- [x] Create battle challenge system (implemented)
- [x] Add red notification badge on drift scoring card (implemented)
- [x] Create accept/deny challenge flow (implemented)
- [x] Implement 24-hour battle expiration (expiration warnings shown)
- [x] Add battle results modal with forced display (implemented)
- [x] Add challenge again, X out, and export buttons (all implemented)

**Dependencies:** Phase 5 (Layout system) ✅, Phase 14 (Friends system) ✅
**Impact:** High - Major feature overhaul

---

## Phase 7: Tandem Mode (Head-to-Head) ✅ COMPLETE
**Goal:** Implement head-to-head tandem battles
**Estimated Time:** 6-8 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Require layout selection (implemented)
- [x] Implement challenger search (similar to battle) (implemented)
- [x] Create challenge acceptance flow (implemented)
- [x] Implement lead/chase position assignment (position selection modal)
- [x] Add "Head to Grid" check-in system (grid check-in modal)
- [x] Auto-calibrate on grid check-in (calibration message after check-in)
- [x] Show "Mode: Tandem Auto Detect" (already implemented in scoring screen)
- [x] Handle tie scenarios (tie detection in results)
- [x] Add tandem results modal (forced display with win/loss/tie)
- [x] Challenge again, export, and close buttons in results

**Dependencies:** Phase 5 (Layout system) ✅, Phase 6 (Battle foundation) ✅
**Impact:** High - New competitive mode

---

## Phase 8: Team Tandem Mode ✅ MOSTLY COMPLETE
**Goal:** Implement multi-driver team tandem
**Estimated Time:** 8-10 hours
**Status:** ✅ Mostly Complete (needs verification)

### Completed ✅
- [x] Create team tandem selection screen (team-tandem.tsx exists)
- [x] Require layout selection (implemented)
- [x] Implement team member selection (friends + search)
- [x] Add friends to team functionality (implemented)
- [x] Enforce 2-6 driver requirement (implemented)
- [x] Team session creation and joining (implemented)
- [x] Team results display (team-results.tsx exists)
- [x] Multi-color GPS overlay (implemented in run-detail.tsx)

### Needs Verification
- [ ] "Head to Grid" check-in for all drivers (check if implemented)
- [ ] Show "Mode: Team Tandem Auto Detect" (verify in scoring screen)
- [ ] Handle driver denials (verify implementation)
- [ ] 24-hour team tandem expiration (verify)
- [ ] Challenge again, X out, and export buttons in results (verify)

**Dependencies:** Phase 5 (Layout system), Phase 14 (Friends system)
**Impact:** High - Complex multi-user feature

---

## Phase 9: Site Lap Feature ✅ MOSTLY COMPLETE
**Goal:** Create layout creation system
**Estimated Time:** 6-8 hours
**Status:** ✅ Mostly Complete (needs verification)

### Completed ✅
- [x] Create site lap screen (sitelap.tsx exists)
- [x] Implement recording from Grid Box (implemented)
- [x] Add GPS-only data capture (no angle) (implemented)
- [x] Create map interface with interactive markers (MapView implemented)
- [x] Add icon selection for all zone types (implemented)
- [x] Require start and stop line selection (validation implemented)
- [x] Implement layout save with name (implemented)
- [x] Auto-sync to current event (implemented)
- [x] Add layout like system (like button implemented)
- [x] Store layout metadata (zones stored in trackConfig)

### Needs Verification
- [ ] Create layout search by likes (verify if implemented)

**Dependencies:** None (but needed by Phases 5, 6, 7, 8)
**Impact:** High - Foundation for layout system

---

## Phase 10: Leaderboards Updates ✅ COMPLETE
**Goal:** Improve leaderboard displays and add filters
**Estimated Time:** 4-5 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Add "Your rank: Not yet ranked" for unranked users
- [x] Auto-scroll to user's rank when opening
- [x] Add filter dropdown (Friends/All) under each section
- [x] Update battle display:
  - Profile picture
  - Username
  - Total wins
  - Win rate percentage
- [x] Separate Tandem into two sections:
  - Tandem (individual)
  - Team Tandem
- [x] Update tandem display (same as battle)
- [x] Update team tandem display:
  - Team name (left)
  - Score (right)
  - Number of members (below name)

**Dependencies:** Phase 14 (Friends system for filters)
**Impact:** Medium - Display improvements

---

## Phase 11: Run History Updates ✅ COMPLETE
**Goal:** Add filters and GHOST overlay feature
**Estimated Time:** 6-8 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Add filter dropdown at top (checkboxes) - All filter types implemented
- [x] Implement GHOST Overlay feature:
  - [x] Checkbox to enable (implemented)
  - [x] Select up to 3 runs (implemented)
  - [x] Overlay GPS track maps (green, blue, yellow) (implemented)
  - [x] Show IMU data for each run (matching colors) (implemented)
  - [x] Add play/pause and slider controls (implemented)
- [x] Update run display cards:
  - [x] Live Telemetry: GPS map thumbnail, top speed, date (implemented)
  - [x] Solo: GPS map thumbnail, end score, highest multiplier, date (implemented)
  - [x] Battle: GPS map thumbnail, win/loss, opponent name, date (implemented)
  - [x] Tandem: GPS map thumbnail, win/loss, opponent name, date (implemented)
  - [x] Team Tandem: GPS map thumbnail, team name, total score, date (implemented)
  - [x] Camera Overlay: GPS map thumbnail, top speed, date (implemented)
- [x] Create detailed run view screens with:
  - [x] Large GPS track map (implemented)
  - [x] Play/pause and slider controls (implemented)
  - [x] 2x3 grid of IMU data (synced with map) (implemented)
  - [x] Export/share button (implemented)
- [x] Add GHOST overlay option in Battle/Tandem views (implemented)
- [x] Implement color-coded GPS tracks (implemented)
- [x] Add team tandem multi-color overlay (implemented)

### Completed ✅
- [x] Interactive MapView with GPS track display (implemented)
- [x] Multi-color GPS track overlays for ghost runs (implemented)
- [x] Team tandem multi-color GPS tracks (implemented)
- [x] Track legend with color coding (implemented)

**Dependencies:** None
**Impact:** High - Major feature addition

---

## Phase 12: Camera Overlay Updates ✅ COMPLETE
**Goal:** Enhance camera overlay with GPS data and export options
**Estimated Time:** 3-4 hours
**Status:** ✅ Complete

### Completed ✅
- [x] GPS data in top left corner during recording
- [x] Post-recording menu (watch replay, export, X)
- [x] Add GPS track map display after recording
- [x] Implement video overlay options (dropdown checkboxes):
  - GPS map
  - Speed
  - Angle
  - Duration
  - G-force
  - GHOSTLINE CLUB Stamp
- [x] Add play/pause and slider controls
- [x] Implement export quality restrictions:
  - Free users: 720p with logo stamp
  - Pro users: Record quality (1080p)

**Dependencies:** None
**Impact:** Medium - Feature enhancement

---

## Phase 13: Profile Page Overhaul ✅ COMPLETE
**Goal:** Complete profile system with car build and events
**Estimated Time:** 6-8 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Profile access via top-right icon (implemented in home screen)
- [x] Implement profile picture change (gallery/camera) (implemented)
- [x] Create "My Car Build" page (car-build.tsx exists with all fields)
- [x] Add edit pencil icon to username (implemented)
- [x] Create "My Events" section (my-events.tsx exists)
- [x] Update "Friends" to "Invite Drivers" (invite-drivers.tsx exists)
- [x] Create invite system:
  - [x] Shareable link (implemented)
  - [x] SMS sharing (implemented)
  - [x] Instagram sharing (implemented)
  - [x] Discord sharing (implemented)

### Completed ✅
- [x] QR code modal for invites (implemented with placeholder - requires react-native-qrcode-svg for full functionality)
- [x] "Upcoming Events" checkbox (next 5) in My Events (implemented)
- [x] Export/share functionality for events (implemented)

**Dependencies:** None
**Impact:** High - User profile system

---

## Phase 14: Friends System Overhaul ✅ COMPLETE
**Goal:** Complete friends and social features
**Estimated Time:** 8-10 hours
**Status:** ✅ Complete

### Completed ✅
- [x] Replace Profile card with Friends card on home screen (implemented)
- [x] Create friends list screen (friends.tsx exists)
- [x] Show active friends with green dot and event (implemented)
- [x] Add filter dropdown:
  - [x] Favorites (implemented)
  - [x] Drivers at your event (implemented)
  - [x] All Friends (implemented)
- [x] Create friend profile view (friend-profile.tsx exists)
- [x] Favorite star (top right) (implemented)
- [x] Remove friend button (bottom) (implemented)
- [x] Implement favorite/unfavorite functionality (implemented)
- [x] Add search button (top right) (implemented)
- [x] Create driver search:
  - [x] Search by name (implemented)
  - [x] Display: profile picture, car model (implemented)
  - [x] Add friend button (implemented)
- [x] Add "Requests" button (top left) with red badge (implemented)
- [x] Create friend requests screen:
  - [x] Profile picture (implemented)
  - [x] Accept (green checkmark) (implemented)
  - [x] Deny (red X) (implemented)

### Completed ✅
- [x] Car build information displays in friend profile (verified - shows make, model, modifications)
- [x] Profile access restriction - users must be friends to view profile (verified)

**Dependencies:** Phase 13 (Profile system)
**Impact:** High - Social features foundation

---

## Implementation Priority Matrix

### High Priority (User-Facing, Core Features)
1. Phase 1: Foundation & UI Polish
2. Phase 2: Home Screen Enhancements
3. Phase 4: Live Telemetry Updates
4. Phase 5: Drift Scoring Overhaul
5. Phase 9: Site Lap Feature (enables other phases)

### Medium Priority (Feature Enhancements)
6. Phase 3: Status Feature
7. Phase 6: Battle Mode Overhaul
8. Phase 10: Leaderboards Updates
9. Phase 11: Run History Updates
10. Phase 12: Camera Overlay Updates

### Lower Priority (Complex Multi-User Features)
11. Phase 7: Tandem Mode
12. Phase 8: Team Tandem Mode
13. Phase 13: Profile Page Overhaul
14. Phase 14: Friends System Overhaul

---

## Estimated Total Time
- **Phase 1:** 2-3 hours (60% complete)
- **Phase 2:** 3-4 hours
- **Phase 3:** 2-3 hours
- **Phase 4:** 4-5 hours
- **Phase 5:** 6-8 hours
- **Phase 6:** 8-10 hours
- **Phase 7:** 6-8 hours
- **Phase 8:** 8-10 hours
- **Phase 9:** 6-8 hours
- **Phase 10:** 4-5 hours
- **Phase 11:** 6-8 hours
- **Phase 12:** 3-4 hours
- **Phase 13:** 6-8 hours
- **Phase 14:** 8-10 hours

**Total:** ~70-95 hours of development

---

## Next Steps
1. Complete Phase 1 (rotating score, status feature)
2. Begin Phase 2 (home screen enhancements)
3. Start Phase 9 (Site Lap) in parallel (needed by other phases)
4. Continue with remaining phases in priority order

---

## Notes
- Some features require backend API support (push notifications, real-time sync)
- Layout system is foundational - prioritize Phase 9
- Friends system enables many social features - prioritize Phase 14
- Consider creating mock/stub implementations for complex features initially










