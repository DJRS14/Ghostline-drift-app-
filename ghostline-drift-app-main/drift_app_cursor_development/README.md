# Drift App Cursor Development

Phase 1: Core drift engine, local run recording, replay, and .glcrun export/import. No backend, no login.

## Structure

- `lib/core/` – time, math, models (TelemetrySample, Run)
- `lib/sensors/` – IMU, GPS, sensor fusion, calibration, confidence
- `lib/drift/` – drift detection, solo scoring, run state machine
- `lib/storage/` – local DB, run repository, layout repo (stub)
- `lib/replay/` – replay controller, timeline interpolator
- `lib/export/` – .glcrun bundle, exporter, importer, manifest
- `lib/ui/screens/` – home, telemetry, scoring, run history, run detail, import
- `lib/ui/widgets/` – telemetry HUD

## Run

```bash
flutter pub get
flutter run
```

Requires location permission (and on iOS, motion if needed). No backend configuration.

See parent [docs/CHANGES_AND_SUMMARY.md](../docs/CHANGES_AND_SUMMARY.md) for full summary.
