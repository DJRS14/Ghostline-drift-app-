# Offline Mode Features

## Features Available Without Internet Connection

### Fully Functional (No Internet Required)
1. **Live Telemetry Recording**
   - Sensor data collection (accelerometer, gyroscope, magnetometer)
   - GPS tracking and location data
   - Real-time telemetry processing
   - Drift detection algorithms
   - All calculations run locally

2. **Drift Scoring (All Modes)**
   - Solo mode scoring (Video Game Style)
   - Online mode scoring (Formula Drift style)
   - Battle mode scoring
   - Tandem/Team Tandem scoring
   - All scoring calculations are client-side

3. **Camera Overlay**
   - Video recording
   - Real-time telemetry overlay on video
   - GPS data display
   - All video processing is local

4. **Run History (Local)**
   - View all locally stored runs
   - Filter runs by type
   - View run details and telemetry data
   - Export/share runs (uses local file system)

5. **Calibration**
   - Device calibration
   - All calibration data stored locally

6. **Site Lap Creation**
   - Record site lap GPS data
   - Create layout with start/stop lines and zones
   - All layout data stored locally

### Partially Functional (Limited Without Internet)
1. **Leaderboards**
   - Can view cached leaderboard data
   - Cannot submit new scores
   - Cannot refresh leaderboard data
   - Cannot see real-time rankings

2. **Battle Mode**
   - Can create battle challenges (stored locally, syncs when online)
   - Cannot send/receive battle invitations
   - Cannot view opponent's runs until synced
   - Cannot see battle results until synced

3. **Tandem/Team Tandem**
   - Can record runs locally
   - Cannot sync with other drivers in real-time
   - Cannot receive tandem invitations
   - Data syncs when connection restored

4. **Friends System**
   - Can view cached friend list
   - Cannot send/receive friend requests
   - Cannot see friend status updates
   - Cannot search for new friends

5. **Profile**
   - Can view and edit local profile data
   - Cannot upload profile pictures (requires internet)
   - Cannot sync profile changes until online

6. **Event Discovery**
   - Can view cached events
   - Cannot discover new events
   - Cannot bookmark new events
   - Cannot sync event status

### Not Available Offline
1. **Real-time Multiplayer Features**
   - Live battle challenges
   - Real-time tandem coordination
   - Team tandem synchronization

2. **Cloud Sync**
   - Uploading runs to cloud
   - Downloading runs from cloud
   - Syncing across devices

3. **Social Features**
   - Sending friend requests
   - Viewing friend activity
   - Sharing to social media (requires internet for upload)

4. **Event Features**
   - Discovering new events
   - Real-time event status
   - Event check-ins

## Data Sync Strategy

When internet connection is restored:
- All locally recorded runs are automatically synced to cloud
- Battle challenges are sent/received
- Friend requests are processed
- Leaderboard submissions are queued and submitted
- Profile changes are synced
- Event bookmarks are synced

## User Experience

The app will:
- Show a connection status indicator when offline
- Queue all actions that require internet
- Automatically sync when connection is restored
- Provide clear feedback about what features are available offline










