# API Documentation

## Overview

This document provides comprehensive documentation for all API functions in the Ghostline Drift App. All functions are located in `services/api.ts` and interact with Supabase backend.

**Base URL**: Configured in `utils/supabase.ts`

**Authentication**: All functions (except `signUp` and `signIn`) require an authenticated user via Supabase Auth.

**Validation**: All functions validate input parameters using `utils/validation.ts` before performing operations. Invalid inputs throw descriptive errors.

**Error Handling**: All functions use `getUserFriendlyError()` to convert errors to user-friendly messages.

**Logging**: All functions use the centralized logger (`createLogger('API')`) and log validation failures.

## Validation

All API functions validate their parameters before execution. Validation errors are logged and thrown with descriptive messages.

**Common Validation Rules**:
- **Email**: Valid email format, max 255 characters
- **Password**: Min 6 characters, max 128 characters
- **Username**: 3-30 characters, alphanumeric + underscore + hyphen
- **UUID**: Valid UUID format (36 characters with dashes)
- **Scores**: Non-negative numbers, max 1,000,000,000
- **Status**: Must be 'idle', 'available', 'drifting', or 'event_selection'
- **Battle Type**: Must be 'one_and_done' or 'best_of_3'
- **Leaderboard Type**: Must be 'global', 'battle', 'tandem', or 'team_tandem'

See `utils/validation.ts` for all available validation functions.

---

## Authentication

### `signUp(email: string, password: string, username: string)`

Creates a new user account and profile.

**Parameters**:
- `email` (string, required): User email address
  - **Validation**: Valid email format, max 255 characters
- `password` (string, required): User password
  - **Validation**: Min 6 characters, max 128 characters
- `username` (string, required): Display username
  - **Validation**: 3-30 characters, alphanumeric + underscore + hyphen

**Returns**: `Promise<{ user: User, profile: UserProfile }>`

**Throws**: 
- Validation error if parameters are invalid
- Error if signup fails

**Example**:
```typescript
const { user, profile } = await signUp('user@example.com', 'password123', 'driver1');
```

**Validation**:
- Email format and length validated
- Password length validated
- Username format and length validated

**Logs**: 
- `INFO`: Sign up attempt
- `WARN`: Validation failure (if any)
- `ERROR`: Sign up auth error or profile creation error
- `INFO`: Profile created successfully

---

### `signIn(email: string, password: string)`

Signs in an existing user.

**Parameters**:
- `email` (string, required): User email address
  - **Validation**: Valid email format, max 255 characters
- `password` (string, required): User password
  - **Validation**: Required (non-empty)

**Returns**: `Promise<{ user: User, profile: UserProfile }>`

**Throws**: 
- Validation error if email is invalid or password is empty
- Error if sign in fails

**Example**:
```typescript
const { user, profile } = await signIn('user@example.com', 'password123');
```

**Validation**:
- Email format and length validated
- Password presence validated

**Logs**:
- `INFO`: Sign in attempt
- `WARN`: Validation failure (if any)
- `ERROR`: Sign in error
- `WARN`: Profile not found (auto-creates)
- `INFO`: Sign in successful

---

### `signOut()`

Signs out the current user.

**Parameters**: None

**Returns**: `Promise<void>`

**Throws**: Error if sign out fails

**Example**:
```typescript
await signOut();
```

---

### `getCurrentUserProfile()`

Gets the current authenticated user's profile.

**Parameters**: None

**Returns**: `Promise<UserProfile | null>`

**Throws**: Returns `null` if not authenticated or error occurs

**Example**:
```typescript
const profile = await getCurrentUserProfile();
if (profile) {
  console.log(profile.username);
}
```

---

### `updateProfile(updates: Partial<UserProfile>)`

Updates the current user's profile.

**Parameters**:
- `updates` (Partial<UserProfile>, required): Profile fields to update

**UserProfile Fields**:
- `username?: string` - Display username
- `email?: string` - Email address
- `profile_picture?: string` - Profile picture URL
- `car_make?: string` - Car make
- `car_model?: string` - Car model
- `car_modifications?: string` - Car modifications
- `has_active_subscription?: boolean` - Subscription status
- `current_status?: 'idle' | 'drifting' | 'event_selection'` - User status
- `current_event_id?: string` - Current event ID

**Returns**: `Promise<UserProfile>`

**Throws**: Error if update fails

**Example**:
```typescript
await updateProfile({
  car_make: 'Nissan',
  car_model: '350Z',
  car_modifications: 'Coilovers, LSD, Turbo'
});
```

**Logs**:
- `INFO`: Updating profile (with field names)
- `ERROR`: Profile update error
- `INFO`: Profile updated successfully

---

### `resetPassword(email: string)`

Sends a password reset email.

**Parameters**:
- `email` (string, required): User email address

**Returns**: `Promise<void>`

**Throws**: Error if email is invalid or reset fails

**Example**:
```typescript
await resetPassword('user@example.com');
```

---

## Runs

### `saveRunToCloud(runResult: RunResult)`

Saves a drift run to Supabase.

**Parameters**:
- `runResult` (RunResult, required): Complete run data

**RunResult Interface**:
```typescript
interface RunResult {
  id: string;
  mode: 'solo' | 'battle' | 'tandem' | 'online';
  samples: TelemetrySample[];
  startTime: number;
  endTime: number;
  duration: number;
  videoUri?: string;
  soloScore?: SoloScore;
  onlineScore?: OnlineScore;
  location?: { latitude: number; longitude: number };
}
```

**Returns**: `Promise<void>`

**Throws**: Error if save fails

**Example**:
```typescript
await saveRunToCloud(runResult);
```

---

### `getUserRuns(limit?: number)`

Gets the current user's runs from Supabase.

**Parameters**:
- `limit` (number, optional): Maximum number of runs to return (default: 100)

**Returns**: `Promise<StoredRun[]>`

**Throws**: Error if fetch fails

**Example**:
```typescript
const runs = await getUserRuns(50);
```

---

### `deleteRunFromCloud(runId: string)`

Deletes a run from Supabase.

**Parameters**:
- `runId` (string, required): Run ID to delete

**Returns**: `Promise<void>`

**Throws**: Error if delete fails

**Example**:
```typescript
await deleteRunFromCloud('run-123');
```

---

## Leaderboards

### `getGlobalLeaderboard()`

Gets the global leaderboard.

**Returns**: `Promise<LeaderboardEntry[]>`

**Example**:
```typescript
const leaderboard = await getGlobalLeaderboard();
```

---

### `getBattleLeaderboard(friendsOnly?: boolean)`

Gets the battle leaderboard.

**Parameters**:
- `friendsOnly` (boolean, optional): Filter to friends only (default: false)

**Returns**: `Promise<LeaderboardEntry[]>`

**Example**:
```typescript
const battleLeaderboard = await getBattleLeaderboard(true);
```

---

### `getTandemLeaderboard(friendsOnly?: boolean)`

Gets the tandem leaderboard.

**Parameters**:
- `friendsOnly` (boolean, optional): Filter to friends only (default: false)

**Returns**: `Promise<LeaderboardEntry[]>`

---

### `getTeamTandemLeaderboard(friendsOnly?: boolean)`

Gets the team tandem leaderboard.

**Parameters**:
- `friendsOnly` (boolean, optional): Filter to friends only (default: false)

**Returns**: `Promise<LeaderboardEntry[]>`

---

### `getFriendsLeaderboard(leaderboardType: 'global' | 'battle' | 'tandem' | 'team_tandem')`

Gets a leaderboard filtered to friends only.

**Parameters**:
- `leaderboardType` (string, required): Type of leaderboard

**Returns**: `Promise<LeaderboardEntry[]>`

---

### `getUserLeaderboardRank(leaderboardType: 'global' | 'battle' | 'tandem' | 'team_tandem')`

Gets the current user's rank on a leaderboard.

**Parameters**:
- `leaderboardType` (string, required): Type of leaderboard

**Returns**: `Promise<number | null>` - Rank number or null if not ranked

**Example**:
```typescript
const rank = await getUserLeaderboardRank('global');
if (rank) {
  console.log(`You are ranked #${rank}`);
}
```

---

### `submitToLeaderboard(runId: string, leaderboardType: string, score: number)`

Submits a run to a leaderboard.

**Parameters**:
- `runId` (string, required): Run ID
- `leaderboardType` (string, required): Leaderboard type
- `score` (number, required): Score to submit

**Returns**: `Promise<void>`

**Throws**: Error if submission fails

---

## Friends

### `getFriends()`

Gets the current user's friends list.

**Returns**: `Promise<UserProfile[]>`

**Example**:
```typescript
const friends = await getFriends();
```

---

### `sendFriendRequest(username: string)`

Sends a friend request to a user.

**Parameters**:
- `username` (string, required): Username to send request to

**Returns**: `Promise<void>`

**Throws**: Error if request fails

**Example**:
```typescript
await sendFriendRequest('driver1');
```

---

### `acceptFriendRequest(requestId: string)`

Accepts a friend request.

**Parameters**:
- `requestId` (string, required): Friend request ID

**Returns**: `Promise<void>`

**Throws**: Error if acceptance fails

---

### `getPendingFriendRequests()`

Gets pending friend requests for the current user.

**Returns**: `Promise<FriendRequest[]>`

**Example**:
```typescript
const requests = await getPendingFriendRequests();
```

---

### `removeFriend(friendId: string)`

Removes a friend from the user's friends list.

**Parameters**:
- `friendId` (string, required): Friend user ID

**Returns**: `Promise<void>`

**Throws**: Error if removal fails

---

### `searchDrivers(query: string)`

Searches for drivers by username.

**Parameters**:
- `query` (string, required): Search query

**Returns**: `Promise<UserProfile[]>`

**Example**:
```typescript
const results = await searchDrivers('driver');
```

---

### `getUserProfile(userId: string)`

Gets a user's profile by ID.

**Parameters**:
- `userId` (string, required): User ID

**Returns**: `Promise<UserProfile>`

**Throws**: Error if user not found

---

## Battles

### `createBattle(opponentId: string, layoutId: string, type: 'one_and_done' | 'best_of_3')`

Creates a new battle challenge.

**Parameters**:
- `opponentId` (string, required): Opponent user ID
- `layoutId` (string, required): Track layout ID
- `type` (string, required): Battle type

**Returns**: `Promise<Battle>`

**Throws**: Error if creation fails

**Example**:
```typescript
const battle = await createBattle('opponent-123', 'layout-456', 'best_of_3');
```

---

### `getBattles()`

Gets all battles for the current user.

**Returns**: `Promise<Battle[]>`

**Example**:
```typescript
const battles = await getBattles();
```

---

### `acceptBattle(battleId: string)`

Accepts a battle challenge.

**Parameters**:
- `battleId` (string, required): Battle ID

**Returns**: `Promise<void>`

**Throws**: Error if acceptance fails

---

### `denyBattle(battleId: string)`

Denies a battle challenge.

**Parameters**:
- `battleId` (string, required): Battle ID

**Returns**: `Promise<void>`

**Throws**: Error if denial fails

---

### `submitBattleRun(battleId: string, runId: string, score: number)`

Submits a run for a battle.

**Parameters**:
- `battleId` (string, required): Battle ID
- `runId` (string, required): Run ID
- `score` (number, required): Run score

**Returns**: `Promise<void>`

**Throws**: Error if submission fails

**Note**: Automatically completes battle if both players have submitted.

---

### `getPendingBattleCount()`

Gets the count of pending battle challenges.

**Returns**: `Promise<number>`

**Example**:
```typescript
const count = await getPendingBattleCount();
```

---

### `getUnviewedBattleResults()`

Gets completed battles with unviewed results.

**Returns**: `Promise<BattleResult[]>`

---

### `markBattleResultsViewed(battleId: string)`

Marks battle results as viewed.

**Parameters**:
- `battleId` (string, required): Battle ID

**Returns**: `Promise<void>`

---

### `getUserBattleWinRate(userId: string)`

Gets a user's battle win rate.

**Parameters**:
- `userId` (string, required): User ID

**Returns**: `Promise<number>` - Win rate percentage (0-100)

---

## Tandems (Head-to-Head)

### `createTandemChallenge(opponentUsername: string, trackId?: string)`

Creates a new tandem challenge (head-to-head).

**Parameters**:
- `opponentUsername` (string, required): Opponent username
  - **Validation**: Valid username format (3-30 characters)
- `trackId` (string, optional): Track layout ID
  - **Validation**: Valid UUID if provided

**Returns**: `Promise<string>` - Tandem challenge ID

**Throws**: Error if creation fails

**Example**:
```typescript
const tandemId = await createTandemChallenge('driver1', 'layout-123');
```

**Note**: Uses `battles` table with `metadata->>mode = 'tandem'` to distinguish from regular battles.

---

### `getTandemChallenges()`

Gets all tandem challenges for the current user.

**Returns**: `Promise<TandemChallenge[]>`

**Example**:
```typescript
const tandems = await getTandemChallenges();
```

---

### `getTandemChallenge(tandemId: string)`

Gets a single tandem challenge by ID.

**Parameters**:
- `tandemId` (string, required): Tandem challenge ID
  - **Validation**: Valid UUID

**Returns**: `Promise<TandemChallenge | null>`

**Throws**: Error if validation fails

---

### `acceptTandemChallenge(tandemId: string)`

Accepts a tandem challenge.

**Parameters**:
- `tandemId` (string, required): Tandem challenge ID
  - **Validation**: Valid UUID

**Returns**: `Promise<void>`

**Throws**: Error if acceptance fails

**Note**: After acceptance, user should select position (Lead/Chase) and check in to grid.

---

### `denyTandemChallenge(tandemId: string)`

Denies a tandem challenge.

**Parameters**:
- `tandemId` (string, required): Tandem challenge ID
  - **Validation**: Valid UUID

**Returns**: `Promise<void>`

**Throws**: Error if denial fails

---

### `submitTandemRun(tandemId: string, runId: string)`

Submits a run for a tandem challenge.

**Parameters**:
- `tandemId` (string, required): Tandem challenge ID
  - **Validation**: Valid UUID
- `runId` (string, required): Run ID
  - **Validation**: Valid UUID

**Returns**: `Promise<void>`

**Throws**: Error if submission fails

**Note**: Automatically completes tandem if both players have submitted. Determines winner based on scores.

---

### `getPendingTandemCount()`

Gets the count of pending tandem challenges.

**Returns**: `Promise<number>`

**Example**:
```typescript
const count = await getPendingTandemCount();
```

---

### `getUserTandemWinRate(userId: string)`

Gets a user's tandem win rate.

**Parameters**:
- `userId` (string, required): User ID
  - **Validation**: Valid UUID

**Returns**: `Promise<number>` - Win rate percentage (0-100)

---

### `getUnviewedTandemResults()`

Gets completed tandem challenges with unviewed results.

**Returns**: `Promise<TandemResult[]>`

**Example**:
```typescript
const results = await getUnviewedTandemResults();
if (results.length > 0) {
  // Show results modal
}
```

**Note**: Returns most recent unviewed result. Used for forced display of results modal.

---

### `markTandemResultsViewed(tandemId: string)`

Marks tandem results as viewed.

**Parameters**:
- `tandemId` (string, required): Tandem challenge ID
  - **Validation**: Valid UUID

**Returns**: `Promise<void>`

**Throws**: Error if update fails

**Note**: Updates `results_viewed` timestamp to prevent modal from reappearing.

---

## Layouts

### `saveLayoutToCloud(layout: Layout)`

Saves a track layout to Supabase.

**Parameters**:
- `layout` (Layout, required): Layout object

**Layout Interface**:
```typescript
interface Layout {
  id: string;
  name: string;
  eventId?: string;
  eventName?: string;
  trackConfig: TrackConfig;
  createdAt: string;
  updatedAt: string;
  likes?: number;
  createdBy?: string;
}
```

**Returns**: `Promise<void>`

**Throws**: Error if save fails

---

### `getLayoutsFromCloud(query?: string, eventId?: string)`

Gets layouts from Supabase.

**Parameters**:
- `query` (string, optional): Search query
- `eventId` (string, optional): Filter by event ID

**Returns**: `Promise<Layout[]>`

**Example**:
```typescript
const layouts = await getLayoutsFromCloud('track', 'event-123');
```

---

### `likeLayoutCloud(layoutId: string)`

Likes a layout (increments like count).

**Parameters**:
- `layoutId` (string, required): Layout ID

**Returns**: `Promise<void>`

**Throws**: Error if like fails

---

## Status

### `updateUserStatus(status: string, eventId?: string)`

Updates the user's current status.

**Parameters**:
- `status` (string, required): Status ('idle' | 'drifting' | 'event_selection')
- `eventId` (string, optional): Current event ID

**Returns**: `Promise<void>`

**Throws**: Error if update fails

**Example**:
```typescript
await updateUserStatus('drifting', 'event-123');
```

---

### `getUsersByStatus(status: string, eventId?: string)`

Gets users matching a specific status.

**Parameters**:
- `status` (string, required): Status to filter by
- `eventId` (string, optional): Event ID to filter by

**Returns**: `Promise<UserProfile[]>`

**Example**:
```typescript
const driftingUsers = await getUsersByStatus('drifting', 'event-123');
```

---

## Team Sessions

### `createTeamSession(teamName: string, trackId?: string)`

Creates a new team tandem session.

**Parameters**:
- `teamName` (string, required): Team name
- `trackId` (string, optional): Track layout ID

**Returns**: `Promise<TeamSession>`

**Throws**: Error if creation fails

---

### `joinTeamSession(sessionId: string)`

Joins an existing team tandem session.

**Parameters**:
- `sessionId` (string, required): Session ID

**Returns**: `Promise<void>`

**Throws**: Error if join fails

---

### `submitTeamRun(sessionId: string, runId: string)`

Submits a run for a team tandem session.

**Parameters**:
- `sessionId` (string, required): Session ID
- `runId` (string, required): Run ID

**Returns**: `Promise<void>`

**Throws**: Error if submission fails

---

### `completeTeamSession(sessionId: string)`

Completes a team session and calculates team score.

**Parameters**:
- `sessionId` (string, required): Session ID

**Returns**: `Promise<void>`

**Throws**: Error if completion fails

**Note**: Only team lead can complete session. Requires at least 2 members with runs.

---

## Events & Bookmarks

### `getBookmarkedEvents()`

Gets the current user's bookmarked events.

**Returns**: `Promise<any[]>` - Array of event IDs

**Example**:
```typescript
const events = await getBookmarkedEvents();
```

**Note**: Currently returns event IDs. Full event details require GHOSTLINE CLUB integration.

---

### `bookmarkEvent(eventId: string)`

Bookmarks an event.

**Parameters**:
- `eventId` (string, required): Event ID to bookmark

**Returns**: `Promise<void>`

**Throws**: Error if bookmark fails

**Example**:
```typescript
await bookmarkEvent('event-123');
```

**Note**: Requires `bookmarked_events` column in `profiles` table (JSONB array).

---

### `unbookmarkEvent(eventId: string)`

Removes an event bookmark.

**Parameters**:
- `eventId` (string, required): Event ID to unbookmark

**Returns**: `Promise<void>`

**Throws**: Error if unbookmark fails

---

## Images

### `uploadProfilePicture(imageUri: string)`

Uploads a profile picture to Supabase Storage.

**Parameters**:
- `imageUri` (string, required): Local image URI

**Returns**: `Promise<string>` - Storage URL

**Throws**: Error if upload fails

**Status**: ⚠️ Placeholder implementation - needs Supabase Storage setup

**Example**:
```typescript
const url = await uploadProfilePicture(imageUri);
await updateProfile({ profile_picture: url });
```

---

### `uploadCarPicture(imageUri: string)`

Uploads a car build picture to Supabase Storage.

**Parameters**:
- `imageUri` (string, required): Local image URI

**Returns**: `Promise<string>` - Storage URL

**Throws**: Error if upload fails

**Status**: ⚠️ Placeholder implementation - needs Supabase Storage setup

---

## Error Handling

All API functions use `getUserFriendlyError()` to convert errors to user-friendly messages. Network errors are automatically detected and converted to a standard message.

### Error Types
- **Network Errors**: "Network error: Please check your internet connection and try again."
- **Authentication Errors**: "Authentication failed. Please log in again."
- **Validation Errors**: Error message from Supabase
- **Unknown Errors**: "An unexpected error occurred"

### Error Logging
All errors are logged with:
- Error message
- Error stack (if available)
- Context data (function parameters, user ID, etc.)

---

## Type Definitions

### `UserProfile`
```typescript
interface UserProfile {
  id: string;
  username: string;
  email: string;
  profile_picture?: string;
  car_make?: string;
  car_model?: string;
  car_modifications?: string;
  has_active_subscription: boolean;
  subscription_expires_at?: string;
  current_status?: 'idle' | 'drifting' | 'event_selection';
  current_event_id?: string;
}
```

### `LeaderboardEntry`
```typescript
interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  details?: string;
  profile_picture?: string;
  user_id: string;
  total_wins?: number;
  win_rate?: number;
  team_members?: number;
}
```

### `Battle`
```typescript
interface Battle {
  id: string;
  challenger_id: string;
  opponent_id: string;
  layout_id: string;
  type: 'one_and_done' | 'best_of_3';
  status: 'pending' | 'accepted' | 'completed' | 'results';
  challenger_run_id?: string;
  opponent_run_id?: string;
  challenger_score?: number;
  opponent_score?: number;
  created_at: string;
  expires_at: string;
  results_viewed?: string;
  metadata?: { mode?: 'tandem' | 'battle' };
}
```

### `TandemChallenge`
```typescript
interface TandemChallenge {
  id: string;
  challenger_id: string;
  opponent_id: string;
  track_id?: string;
  status: 'pending' | 'accepted' | 'completed' | 'expired';
  challenger_run_id?: string;
  opponent_run_id?: string;
  winner_id?: string;
  expires_at: string;
  results_viewed?: string;
  created_at: string;
  challenger?: { username: string; profile_picture?: string };
  opponent?: { username: string; profile_picture?: string };
  metadata?: { mode: 'tandem' };
}
```

**Note**: Tandem challenges are stored in the `battles` table with `metadata->>mode = 'tandem'` to distinguish from regular battles.

---

## Rate Limiting

Currently no rate limiting is implemented. Consider adding:
- Request throttling
- Per-user rate limits
- Per-endpoint rate limits

---

## Versioning

Current API version: **1.0**

No versioning strategy implemented yet. Consider:
- API version in URL path
- Version headers
- Backward compatibility

---

**Last Updated**: Current
**Maintained By**: Development Team

