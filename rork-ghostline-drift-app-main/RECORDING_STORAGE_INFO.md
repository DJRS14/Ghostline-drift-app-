# Recording Storage Information

## Where Recordings Are Stored

### 1. **Telemetry Data (GPS, Sensors, Scores)**
- **Local Storage**: Saved to AsyncStorage (device's local storage)
  - Storage Key: `@ghostline_runs`
  - Location: Device's app-specific storage directory
  - Format: JSON data stored locally
  - Retention: Last 100 runs are kept locally

- **Cloud Storage**: Synced to Supabase database
  - Table: `runs`
  - Includes: GPS coordinates, sensor samples, scores, timestamps
  - Accessible from any device when logged in

### 2. **Video Recordings (Camera Overlay)**
- **Temporary Storage**: Videos are initially saved to the device's temporary directory
  - Platform: iOS/Android temporary file system
  - Format: MP4 video files
  - Quality: 
    - Free users: 720p with GHOSTLINE logo stamp
    - Pro users: 1080p (record quality)

- **Video URI Storage**: The video file URI is saved with the run data
  - Stored in: `StoredRun.videoUri` field
  - Saved to: AsyncStorage and Supabase (as part of run metadata)
  - Note: The actual video file remains on the device's file system

### 3. **Accessing Recordings**

#### View Run History
- Navigate to: **Run History** screen
- Shows: All saved runs with telemetry data
- Video playback: Available if `videoUri` is present in run data

#### Export/Share Recordings
- From Run History: Tap on a run → "Export (share)"
- From Camera screen: After recording → "Export run (share)"
- Shares: Telemetry data summary and video file (if available)

### 4. **Storage Locations by Platform**

#### iOS
- AsyncStorage: `Library/Application Support/[App Bundle ID]/`
- Video files: `tmp/` directory (temporary, may be cleared by system)
- Note: Videos in `tmp/` are not permanent - consider moving to Documents directory for long-term storage

#### Android
- AsyncStorage: App's private data directory (`/data/data/[package]/`)
- Video files: App's cache directory or external storage (if permissions granted)

### 5. **Important Notes**

⚠️ **Video File Persistence**
- Video files are stored in temporary directories
- They may be automatically deleted by the system to free up space
- The video URI is saved with run data, but the file itself may not persist indefinitely
- For long-term storage, consider implementing video export to device's photo library or cloud storage

✅ **Telemetry Data Persistence**
- Telemetry data (GPS, sensors, scores) is fully persisted
- Saved both locally and in cloud (Supabase)
- Accessible from Run History screen
- Can be exported/shared at any time

### 6. **Future Improvements**

Consider implementing:
- Video export to device photo library
- Cloud video storage (e.g., Supabase Storage)
- Video compression for smaller file sizes
- Automatic cleanup of old video files
- Option to save videos permanently vs. temporarily








