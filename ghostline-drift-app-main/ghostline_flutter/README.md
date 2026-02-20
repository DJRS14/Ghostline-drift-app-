# Ghostline Flutter

Flutter version of Ghostline Drift App – same Supabase backend, auth, subscription gate, tabs (Home, Status, Profile). Feature screens are placeholders.

## Setup

1. From this folder: `flutter pub get`
2. If no `android/` or `ios/` folders exist: run `flutter create .` (answer n to overwrite).
3. Run with Supabase credentials, e.g.:
   `flutter run --dart-define=SUPABASE_URL=YOUR_URL --dart-define=SUPABASE_ANON_KEY=YOUR_KEY`

See parent [docs/CHANGES_AND_SUMMARY.md](../docs/CHANGES_AND_SUMMARY.md) for full change log.
