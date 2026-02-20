# Ghostline Drift

**Same project, new iteration:** we've pivoted from React Native (Expo) to **Flutter**. This repo contains the Flutter apps and, for reference, the previous React Native version.

## Current version (Flutter)

| Project | Path | Description |
|---------|------|-------------|
| **Ghostline Flutter** | `ghostline_flutter/` | Main app: Supabase auth, subscription, tabs (Home, Status, Profile). Same backend as the previous Expo app. |
| **Drift App Cursor Development** | `drift_app_cursor_development/` | Standalone drift engine: local recording, replay, .glcrun export/import. No backend (Phase 1). |

## Previous version (React Native / Expo)

| Project | Path | Description |
|---------|------|-------------|
| **Ghostline Drift (Expo)** | `rork-ghostline-drift-app-main/` | Legacy React Native/Expo app. Kept for reference; new development is in Flutter. |

## Documentation

- **Changes and summary**: [docs/CHANGES_AND_SUMMARY.md](docs/CHANGES_AND_SUMMARY.md)
- **Ghostline Flutter**: [ghostline_flutter/README.md](ghostline_flutter/README.md)
- **Drift App Cursor Development**: [drift_app_cursor_development/README.md](drift_app_cursor_development/README.md)

## Quick start (Flutter)

```bash
# Main app (Supabase)
cd ghostline_flutter
flutter pub get
flutter run   # use --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=... for backend

# Standalone drift engine (no backend)
cd drift_app_cursor_development
flutter pub get
flutter run
```

## Pushing to GitHub

Use the **same GitHub repository** as before. From the repo root:

```bash
git add .
git status
git commit -m "Pivot to Flutter: add ghostline_flutter and drift_app_cursor_development; RN app in rork-ghostline-drift-app-main for reference"
git push origin main
```

(Use your actual default branch name if it's not `main`.)
