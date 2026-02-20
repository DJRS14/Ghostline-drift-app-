# Developer Mapping & Architecture Guide

## 📁 Project Structure

```
rork-ghostline-drift-app-main/
├── app/                          # Expo Router screens (file-based routing)
│   ├── (tabs)/                  # Tab navigation screens
│   │   ├── _layout.tsx          # Tab bar configuration
│   │   ├── index.tsx            # Home/Dashboard screen
│   │   ├── status.tsx           # Status selection screen (slide-up modal)
│   │   ├── friends.tsx          # Friends management screen
│   │   └── profile.tsx          # User profile screen
│   ├── _layout.tsx              # Root layout & navigation
│   ├── login.tsx                # Authentication screen
│   ├── subscription.tsx         # Subscription/paywall screen
│   ├── telemetry.tsx            # Live telemetry display (with GPS map)
│   ├── scoring.tsx              # Drift scoring (solo/battle/tandem)
│   ├── camera.tsx               # Camera overlay recording
│   ├── leaderboards.tsx         # Global & mode-specific leaderboards
│   ├── history.tsx              # Run history with filters
│   ├── battles.tsx              # Battle challenges management
│   ├── tandems.tsx              # Tandem challenges (head-to-head)
│   ├── tandem-results.tsx       # Tandem results comparison
│   ├── team-tandem.tsx          # Team tandem session management
│   ├── team-results.tsx         # Team tandem results
│   ├── sitelap.tsx              # Site lap layout creation
│   ├── run-detail.tsx           # Detailed run view with GHOST overlay
│   ├── friend-profile.tsx       # Individual friend profile view
│   ├── car-build.tsx            # Car build management
│   ├── my-events.tsx            # Bookmarked events
│   ├── invite-drivers.tsx       # Driver invitation system
│   └── +not-found.tsx           # 404 screen
├── services/                     # Business logic & API layer
│   ├── api.ts                   # Supabase API functions
│   ├── runStorage.ts            # Run data persistence
│   └── layoutStorage.ts         # Track layout management
├── hooks/                        # Custom React hooks
│   └── useTelemetryRecording.ts # Telemetry & scoring logic
├── contexts/                     # React contexts
│   └── AuthContext.tsx          # Authentication & user state
├── utils/                        # Utility functions
│   ├── supabase.ts              # Supabase client configuration
│   ├── telemetry.ts             # Telemetry calculations
│   ├── responsive.ts            # Responsive design helpers
│   ├── logger.ts                # Centralized logging
│   ├── validation.ts            # Input validation utilities
│   ├── retry.ts                 # Retry utility with exponential backoff
│   └── maps.ts                  # Map utilities (MapView wrapper)
├── constants/                    # App constants
│   ├── colors.ts                # Theme colors
│   └── sponsors.ts              # Sponsor logos
└── assets/                       # Static assets
    └── images/                  # Images & icons
```

## 🗺️ Route Mapping

### Tab Routes (`/(tabs)/`)
| Route | Screen | Description | Auth Required |
|-------|--------|-------------|---------------|
| `/` | `index.tsx` | Home/Dashboard | ✅ |
| `/status` | `status.tsx` | Status selection (slide-up modal) | ✅ |
| `/friends` | `friends.tsx` | Friends management | ✅ |
| `/profile` | `profile.tsx` | User profile | ✅ |

### Stack Routes
| Route | Screen | Description | Auth Required |
|-------|--------|-------------|---------------|
| `/login` | `login.tsx` | Sign in/Sign up | ❌ |
| `/subscription` | `subscription.tsx` | Premium subscription | ❌ |
| `/telemetry` | `telemetry.tsx` | Live telemetry (with GPS map) | ✅ Premium |
| `/scoring` | `scoring.tsx` | Drift scoring (with layout system) | ✅ Premium |
| `/camera` | `camera.tsx` | Camera overlay | ✅ Premium |
| `/leaderboards` | `leaderboards.tsx` | Leaderboards | ✅ Premium |
| `/history` | `history.tsx` | Run history | ✅ Premium |
| `/battles` | `battles.tsx` | Battle challenges | ✅ Premium |
| `/tandems` | `tandems.tsx` | Tandem challenges (head-to-head) | ✅ Premium |
| `/tandem-results` | `tandem-results.tsx` | Tandem results comparison | ✅ Premium |
| `/team-tandem` | `team-tandem.tsx` | Team tandem session | ✅ Premium |
| `/team-results` | `team-results.tsx` | Team tandem results | ✅ Premium |
| `/sitelap` | `sitelap.tsx` | Site lap creation | ✅ Premium |
| `/run-detail` | `run-detail.tsx` | Run details | ✅ Premium |
| `/friend-profile` | `friend-profile.tsx` | Friend profile | ✅ Premium |
| `/car-build` | `car-build.tsx` | Car build | ✅ |
| `/my-events` | `my-events.tsx` | My events | ✅ |
| `/invite-drivers` | `invite-drivers.tsx` | Invite drivers | ✅ |

### Route Parameters
- `/scoring?battleId={id}` - Scoring screen with battle context
- `/scoring?tandemId={id}&position={lead|chase}` - Scoring screen with tandem context and position
- `/scoring?teamSessionId={id}` - Scoring screen with team tandem context
- `/run-detail?runId={id}` - Run detail with specific run
- `/friend-profile?friendId={id}` - Friend profile with friend ID
- `/tandem-results?tandemId={id}` - Tandem results with specific tandem challenge
- `/team-results?sessionId={id}` - Team results with specific team session

## 🔄 Data Flow

### Authentication Flow
```
User → login.tsx → AuthContext → Supabase Auth → User Profile → App State
```

### Run Recording Flow
```
User → scoring.tsx/telemetry.tsx → useTelemetryRecording → 
Sensors (Accel/Gyro/Mag) → GPS → Telemetry Samples → 
saveRun() → runStorage.ts → AsyncStorage + Supabase → 
history.tsx → run-detail.tsx
```

### Battle Flow
```
User → battles.tsx → createBattle() → Supabase → 
Push Notification → Opponent → acceptBattle() → 
scoring.tsx?battleId → submitBattleRun() → 
Battle Results → Push Notification → Results Modal
```

### Layout Creation Flow
```
User → sitelap.tsx → GPS Recording → Zone Marking → 
saveLayoutLocal() → layoutStorage.ts → AsyncStorage + Supabase → 
scoring.tsx → Layout Selection → Auto-start Mode
```

## 🧩 Component Architecture

### Screen Components
All screens follow this pattern:
```typescript
export default function ScreenName() {
  // 1. Hooks
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  // 2. State
  const [data, setData] = useState();
  
  // 3. Effects
  useEffect(() => { /* load data */ }, []);
  
  // 4. Handlers
  const handleAction = async () => { /* ... */ };
  
  // 5. Render
  return (/* JSX */);
}
```

### Service Layer Pattern
```typescript
// services/api.ts
export async function functionName(params) {
  log.info('Operation started', { params });
  
  // 1. Validation (before any operations)
  const paramValidation = validateRequired(params, 'Parameter');
  if (!validateAndLog(paramValidation, 'functionName params')) {
    throw new Error(paramValidation.error);
  }
  
  try {
    // 2. Auth check
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    
    // 3. Supabase operation
    const { data, error } = await supabase.from('table').operation();
    
    // 4. Error handling
    if (error) {
      log.error('Operation failed', error);
      throw getUserFriendlyError(error);
    }
    
    // 5. Success
    log.info('Operation successful', { data });
    return data;
  } catch (error) {
    log.error('Operation failed', error);
    throw error;
  }
}
```

## 🔌 Service Layer Mapping

### `services/api.ts` - Supabase API Functions

#### Authentication
- `signUp(email, password, username)` - Create new user
- `signIn(email, password)` - Sign in user
- `signOut()` - Sign out user
- `getCurrentUserProfile()` - Get current user profile
- `updateProfile(updates)` - Update user profile
- `resetPassword(email)` - Reset password

#### Runs
- `saveRunToCloud(runResult)` - Save run to Supabase
- `getUserRuns(limit)` - Get user's runs
- `deleteRunFromCloud(runId)` - Delete run

#### Leaderboards
- `getGlobalLeaderboard()` - Global leaderboard
- `getBattleLeaderboard(friendsOnly)` - Battle leaderboard
- `getTandemLeaderboard(friendsOnly)` - Tandem leaderboard
- `getTeamTandemLeaderboard(friendsOnly)` - Team tandem leaderboard
- `getFriendsLeaderboard(type)` - Friends-only leaderboard
- `getUserLeaderboardRank(type)` - Get user's rank
- `submitToLeaderboard(runId, type, score)` - Submit to leaderboard

#### Friends
- `getFriends()` - Get user's friends
- `sendFriendRequest(username)` - Send friend request
- `acceptFriendRequest(requestId)` - Accept request
- `getPendingFriendRequests()` - Get pending requests
- `removeFriend(friendId)` - Remove friend
- `searchDrivers(query)` - Search for drivers

#### Battles
- `createBattle(opponentId, layoutId, type)` - Create battle
- `getBattles()` - Get user's battles
- `getBattle(battleId)` - Get single battle
- `acceptBattle(battleId)` - Accept battle
- `denyBattle(battleId)` - Deny battle
- `submitBattleRun(battleId, runId, score)` - Submit battle run
- `getPendingBattleCount()` - Get pending count
- `getUserBattleWinRate(userId)` - Get battle win rate
- `getUnviewedBattleResults()` - Get unviewed results
- `markBattleResultsViewed(battleId)` - Mark as viewed

#### Tandems (Head-to-Head)
- `createTandemChallenge(opponentUsername, trackId)` - Create tandem challenge
- `getTandemChallenges()` - Get user's tandem challenges
- `getTandemChallenge(tandemId)` - Get single tandem challenge
- `acceptTandemChallenge(tandemId)` - Accept tandem challenge
- `denyTandemChallenge(tandemId)` - Deny tandem challenge
- `submitTandemRun(tandemId, runId)` - Submit tandem run
- `getPendingTandemCount()` - Get pending count
- `getUserTandemWinRate(userId)` - Get tandem win rate
- `getUnviewedTandemResults()` - Get unviewed results
- `markTandemResultsViewed(tandemId)` - Mark as viewed

#### Layouts
- `saveLayoutToCloud(layout)` - Save layout
- `getLayoutsFromCloud(query, eventId)` - Get layouts
- `likeLayoutCloud(layoutId)` - Like layout

#### Status
- `updateProfile(updates)` - Update profile (includes current_status and current_event_id)
- Status values: 'idle', 'available', 'drifting', 'event_selection'

#### Team Sessions
- `createTeamSession(teamName, trackId)` - Create team session
- `joinTeamSession(sessionId)` - Join session
- `submitTeamRun(sessionId, runId)` - Submit team run
- `completeTeamSession(sessionId)` - Complete session

#### Events & Bookmarks
- `getBookmarkedEvents()` - Get bookmarked events
- `bookmarkEvent(eventId)` - Bookmark event
- `unbookmarkEvent(eventId)` - Unbookmark event

#### Images
- `uploadProfilePicture(imageUri)` - Upload profile picture
- `uploadCarPicture(imageUri)` - Upload car picture

### `services/runStorage.ts` - Run Storage
- `saveRun(runResult)` - Save run (local + cloud)
- `loadAllRuns()` - Load all runs
- `loadRun(runId)` - Load specific run
- `deleteRun(runId)` - Delete run
- `getRunStats()` - Get run statistics

### `services/layoutStorage.ts` - Layout Storage
- `saveLayoutLocal(layout)` - Save layout (local + cloud)
- `loadAllLayoutsLocal()` - Load all layouts
- `searchLayouts(query, eventId)` - Search layouts
- `getLayoutsForEvent(eventId)` - Get layouts for event
- `deleteLayout(layoutId)` - Delete layout
- `likeLayout(layoutId)` - Like layout

## 🎣 Custom Hooks

### `useTelemetryRecording(mode, recordingMode)`
**Purpose**: Manages sensor data collection, drift detection, and scoring

**Returns**:
- `isCalibrated` - Calibration status
- `calibration` - Calibration data
- `isRecording` - Recording status
- `currentTelemetry` - Current telemetry sample
- `samples` - All collected samples
- `currentScore` - Current score
- `comboMultiplier` - Combo multiplier
- `handleCalibrate()` - Calibrate function
- `startRecording()` - Start recording
- `stopRecording()` - Stop recording
- `getRunResult()` - Get final run result

**Used By**: `scoring.tsx`, `telemetry.tsx`, `camera.tsx`, `sitelap.tsx`

## 🎨 Context Providers

### `AuthContext`
**Provides**:
- `user` - Current user object (includes current_status and current_event_id)
- `isLoading` - Loading state
- `theme` - Current theme ('light' | 'dark')
- `setTheme(theme)` - Set theme
- `login(email, password)` - Sign in
- `signup(username, email, password)` - Sign up
- `logout()` - Sign out
- `toggleTheme()` - Toggle theme
- `updateSubscription(hasSubscription)` - Update subscription
- `refreshUser()` - Refresh user data from server

**Used By**: All screens

## 🗄️ Database Schema

### Tables
- `profiles` - User profiles
- `runs` - Drift run data
- `leaderboards` - Leaderboard entries
- `friends` - Friend relationships
- `friend_requests` - Friend requests
- `battles` - Battle challenges
- `layouts` - Track layouts
- `team_sessions` - Team tandem sessions
- `team_session_members` - Team session members

### Key Columns
- `profiles.current_status` - User status ('idle' | 'drifting' | 'event_selection')
- `profiles.current_event_id` - Current event ID
- `profiles.bookmarked_events` - Bookmarked event IDs (JSONB)
- `runs.telemetry_samples` - Telemetry data (JSONB)
- `runs.solo_score` - Solo score (JSONB)
- `runs.online_score` - Online score (JSONB)
- `battles.status` - Battle/Tandem status ('pending' | 'accepted' | 'completed' | 'expired')
- `battles.metadata->>mode` - Mode type ('battle' | 'tandem' | null)
- `battles.results_viewed` - Timestamp when results were viewed (for forced modal display)

## 🔐 Authentication & Authorization

### Row Level Security (RLS)
All tables have RLS policies:
- Users can read their own data
- Users can update their own data
- Users can read public data (leaderboards, layouts)
- Users can create their own data

### Subscription Checks
Premium features check `user.hasActiveSubscription`:
- Live Telemetry
- Drift Scoring
- Camera Overlay
- Leaderboards
- Run History

## 📱 Platform-Specific Code

### File Extensions
- `.native.ts` - Native platforms only (iOS/Android)
- `.web.ts` - Web platform only
- `.ts` - All platforms

### Examples
- `utils/maps.native.ts` - React Native Maps (native only)
- `utils/maps.web.ts` - Web map fallback

## 🎯 Feature Dependencies

### Site Lap → Scoring/Battle
Site Lap creates layouts that are required for:
- Solo mode (auto-start)
- Battle mode (required)
- Tandem modes (required)

### Friends → Battles/Tandem
Friends system enables:
- Battle challenges
- Tandem partner selection (head-to-head)
- Team tandem team building

### Tandem Flow
1. **Create Challenge**: Select layout → Search opponent → Create challenge
2. **Accept Challenge**: Accept → Select position (Lead/Chase) → Grid check-in → Start run
3. **Complete Run**: Both players complete runs → Results calculated automatically
4. **View Results**: Forced modal display → Challenge again / Export / Close

### Status → Friends/Battles
User status enables:
- Finding friends at same event
- Filtering drivers by event
- Auto-filling status in layouts

## ✅ Validation System

### Validation Utilities (`utils/validation.ts`)
All input validation is centralized in `utils/validation.ts`:

**String Validations**:
- `validateEmail()` - Email format validation
- `validatePassword()` - Password strength (min length)
- `validateUsername()` - Username format (alphanumeric, underscore, hyphen)
- `validateRequired()` - Required field check
- `validateStringLength()` - String length range
- `validateLayoutName()` - Layout name validation

**Number Validations**:
- `validateNumberRange()` - Number within min/max range
- `validatePositiveInteger()` - Positive integer check
- `validateScore()` - Score validation (0 to max)
- `validateCarYear()` - Car year validation (1900 to current+1)

**Type Validations**:
- `validateUUID()` - UUID format validation
- `validateStatus()` - Status enum validation
- `validateBattleType()` - Battle type enum validation
- `validateLeaderboardType()` - Leaderboard type enum validation
- `validateScoringMode()` - Scoring mode enum validation

**Special Validations**:
- `validateCarMakeModel()` - Car make/model validation
- `validateImageUri()` - Image URI format validation

**Utility Functions**:
- `validateAll()` - Validate multiple conditions
- `validateAndLog()` - Validate and log result

### Validation Pattern
```typescript
import { validateEmail, validateAndLog } from '@/utils/validation';

export async function myFunction(email: string) {
  // Validate before any operations
  const emailValidation = validateEmail(email);
  if (!validateAndLog(emailValidation, 'myFunction email')) {
    throw new Error(emailValidation.error);
  }
  
  // Continue with function logic...
}
```

### Validation Coverage
- ✅ **API Functions**: 95% complete - All API functions have validation
- ✅ **Service Functions**: 90% complete - Run and layout storage validated
- ⏳ **Screen Components**: 0% complete - Form validation pending

See `VALIDATION_IMPLEMENTATION_SUMMARY.md` for detailed coverage.

## 🐛 Error Handling Pattern

### Service Layer
```typescript
try {
  // 1. Validation first
  const validation = validateRequired(param, 'Parameter');
  if (!validateAndLog(validation, 'functionName param')) {
    throw new Error(validation.error);
  }
  
  // 2. Operation
  log.info('Operation started');
  const result = await operation();
  log.info('Operation successful');
  return result;
} catch (error: any) {
  log.error('Operation failed', error);
  throw getUserFriendlyError(error);
}
```

### Screen Layer
```typescript
const handleSubmit = async () => {
  // Validate before submission
  const validation = validateUsername(username);
  if (!validation.isValid) {
    Alert.alert('Validation Error', validation.error);
    return;
  }
  
  try {
    await operation();
    Alert.alert('Success', 'Operation completed');
  } catch (error: any) {
    log.error('Screen operation failed', error);
    Alert.alert('Error', error?.message || 'Operation failed');
  }
};
```

## 📊 State Management

### Local State
- `useState` for component-specific state
- `useRef` for mutable values
- `useMemo` for computed values

### Global State
- `AuthContext` for user/auth state
- `AsyncStorage` for persistent local data
- `Supabase` for cloud data

### No Redux/Zustand
Currently using React Context + Supabase for state management.

## 🔄 Data Synchronization

### Offline-First
1. Save to `AsyncStorage` first
2. Sync to Supabase when online
3. Merge local + cloud on load

### Conflict Resolution
- Cloud data takes precedence
- Local data is merged with cloud
- Timestamps used for ordering

## 🧪 Testing Strategy

### Unit Tests
- Service functions
- Utility functions
- Custom hooks

### Integration Tests
- API calls
- Data persistence
- Navigation flows

### E2E Tests
- User flows
- Feature workflows
- Error scenarios

## 📚 Key Dependencies

### Core
- `expo` - Expo framework
- `expo-router` - File-based routing
- `react-native` - React Native core
- `@supabase/supabase-js` - Backend

### UI
- `lucide-react-native` - Icons
- `react-native-safe-area-context` - Safe areas
- `react-native-maps` - Maps (native)

### Sensors
- `expo-sensors` - Device sensors
- `expo-location` - GPS
- `expo-camera` - Camera

### Storage
- `@react-native-async-storage/async-storage` - Local storage
- `expo-image-picker` - Image selection
- `expo-clipboard` - Clipboard

## 🚀 Development Workflow

### Adding a New Feature
1. Create screen in `app/`
2. Add route to `_layout.tsx` if needed
3. Create API functions in `services/api.ts`
4. Add logging with `createLogger()`
5. Add error handling
6. Test offline and online
7. Update this documentation

### Adding a New API Function
1. Add function to `services/api.ts`
2. **Add validation** for all parameters using `utils/validation.ts`
3. Add logging with `createLogger()`
4. Add error handling with `getUserFriendlyError()`
5. Add to API documentation
6. Test with real data (including invalid inputs)
7. Update database schema if needed

## 📋 Implementation Status

### Phase Completion Status

#### ✅ Complete Phases
- **Phase 1: Foundation & UI Polish** ✅ COMPLETE
  - Total runs from run history
  - Clean headers (no "(Tabs)" text)
  - 2x3 grid layout persistence
  - Rotating best score (30-second rotation)
  - Status feature with slide-up modal

- **Phase 2: Home Screen Enhancements** ✅ COMPLETE
  - All score variants implemented (11 variants)
  - 30-second rotation working
  - Random variant selection on app open

- **Phase 3: Status Feature** ✅ COMPLETE
  - Slide-up modal implemented
  - Status options: idle, available, drifting, event_selection
  - Tab bar indicator with color coding
  - Status persistence

- **Phase 4: Live Telemetry Updates** ✅ COMPLETE
  - No data capture until recording starts
  - Compact calibration field
  - GPS track map display
  - Post-recording menu with header

- **Phase 5: Drift Scoring Overhaul** ✅ COMPLETE
  - Layout integration
  - Auto-start mode
  - Layout search/create
  - Mode indicator shows auto-detect status
  - Compact calibration field

- **Phase 6: Battle Mode Overhaul** ✅ COMPLETE
  - Filter icons (Users, MapPin)
  - Online status indicator
  - Event matching badge
  - Battle results modal with forced display
  - Challenge Again, Export, Close buttons
  - Layout requirement enforced

- **Phase 7: Tandem Mode** ✅ COMPLETE
  - Position selection (Lead/Chase)
  - Grid check-in system
  - Tandem results modal
  - Challenge Again, Export, Close buttons
  - Win rate tracking

- **Phase 10: Leaderboards Updates** ✅ COMPLETE
  - "Not yet ranked" display
  - Auto-scroll to user rank
  - Friends/All filter
  - Tandem section separation (Individual vs Team)
  - Enhanced displays (profile pics, wins, win rates)

- **Phase 12: Camera Overlay Updates** ✅ COMPLETE
  - GPS track map display
  - Video overlay options dropdown
  - Play/pause and slider controls
  - Export quality restrictions (720p free, 1080p pro)

#### ⚠️ Mostly Complete Phases (Needs Verification)
- **Phase 8: Team Tandem Mode** ⚠️ MOSTLY COMPLETE
  - ✅ Team creation and joining
  - ✅ Layout selection required
  - ✅ Team member selection (2-6 drivers)
  - ✅ Team results display
  - ✅ Multi-color GPS overlay
  - ⚠️ Needs verification: Grid check-in, auto-detect mode display, challenge again/export buttons

- **Phase 9: Site Lap Feature** ⚠️ MOSTLY COMPLETE
  - ✅ Interactive map with zone marking
  - ✅ All zone types (Grid Box, Start, Finish, Clips, Decel)
  - ✅ Layout saving with validation
  - ✅ Auto-sync to current event
  - ✅ Like system
  - ⚠️ Needs verification: Layout search by likes

- **Phase 11: Run History Updates** ⚠️ MOSTLY COMPLETE
  - ✅ Filter dropdown with all options
  - ✅ GHOST overlay feature (select up to 3 runs)
  - ✅ GPS track maps overlay
  - ✅ IMU data for each run
  - ✅ Play/pause and slider controls
  - ✅ Enhanced run display cards
  - ✅ Detailed run view with 2x3 IMU grid
  - ⚠️ Needs verification: End-to-end testing

- **Phase 13: Profile Page Overhaul** ⚠️ MOSTLY COMPLETE
  - ✅ Profile picture upload (gallery/camera)
  - ✅ Username editing
  - ✅ Car build page
  - ✅ My Events page
  - ✅ Invite Drivers page
  - ✅ Social sharing (Instagram, Discord, SMS)
  - ⚠️ Needs verification: QR code generation, upcoming events checkbox

- **Phase 14: Friends System Overhaul** ⚠️ MOSTLY COMPLETE
  - ✅ Friends list screen
  - ✅ Filter dropdown (All, Favorites, At Event)
  - ✅ Friend profile view
  - ✅ Favorite/unfavorite functionality
  - ✅ Driver search
  - ✅ Friend requests system
  - ⚠️ Needs verification: Car build display in friend profile, profile access restriction

### Testing & Polish Status

#### ✅ Completed
- Loading states on all major screens
- Error handling with user-friendly messages
- Error boundaries implemented
- Comprehensive logging system
- Validation system implemented
- Retry utility for network failures

#### ⏳ Remaining
- Manual testing of all features
- Performance optimization
- Toast notifications (currently using Alerts)
- Haptic feedback
- Skeleton screens
- Offline detection improvements

### Documentation Status

#### ✅ Complete
- `DEVELOPER_MAPPING.md` - Architecture guide
- `API_DOCUMENTATION.md` - API reference
- `MANUAL_TESTING_GUIDE.md` - Step-by-step testing guide
- `VERIFICATION_CHECKLIST.md` - Comprehensive verification checklist
- `TESTING_POLISH_SUMMARY.md` - Testing and polish status
- `TESTING_AND_POLISH_STATUS.md` - Detailed status tracking
- `PHASED_IMPLEMENTATION_PLAN.md` - Phase implementation tracking

#### 📝 Testing Resources
- `VERIFICATION_CHECKLIST.md` - Use this for comprehensive manual testing
- `MANUAL_TESTING_GUIDE.md` - Step-by-step instructions
- `TESTING_AND_POLISH_CHECKLIST.md` - Testing checklist

---

## 🔍 Verification Process

### For New Developers
1. Read `DEVELOPER_MAPPING.md` for architecture overview
2. Review `API_DOCUMENTATION.md` for API reference
3. Check `PHASED_IMPLEMENTATION_PLAN.md` for feature status
4. Use `VERIFICATION_CHECKLIST.md` for testing

### For Testing
1. Follow `VERIFICATION_CHECKLIST.md` systematically
2. Document findings in checklist
3. Report issues with detailed logs
4. Verify edge cases and error scenarios

### For Feature Development
1. Check phase status in `PHASED_IMPLEMENTATION_PLAN.md`
2. Review existing implementation patterns
3. Follow service layer pattern
4. Add validation and logging
5. Update documentation

---

**Last Updated**: Current
**Maintained By**: Development Team
**Status**: Core features complete, verification in progress

