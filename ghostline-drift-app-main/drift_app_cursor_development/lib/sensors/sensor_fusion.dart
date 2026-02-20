import 'dart:async';
import 'dart:math' as math;
import 'imu_stream.dart';
import 'gps_stream.dart';
import 'calibration/calibration_controller.dart';
import 'confidence/confidence_score.dart';
import '../core/models/telemetry_sample.dart';
import '../core/math/angle_utils.dart';
import '../core/time/monotonic_clock.dart';

class SensorFusion {
  final ImuStream imuStream;
  final GpsStream gpsStream;
  final MonotonicClock clock;
  final CalibrationController calibration;

  StreamSubscription<ImuSample>? _imuSub;
  StreamSubscription<GpsSample>? _gpsSub;
  GpsSample? _lastGps;
  double _carYawRad = 0;
  double _lastImuT = 0;
  TelemetrySample? _previousSample;
  final _controller = StreamController<TelemetrySample>.broadcast();

  Stream<TelemetrySample> get stream => _controller.stream;

  SensorFusion({required this.imuStream, required this.gpsStream, required this.clock, required this.calibration});

  void start() {
    _lastImuT = 0;
    _previousSample = null;
    _lastGps = null;
    _carYawRad = calibration.lastCalibration?.integratedYawAtCalEnd ?? 0;
    final cal = calibration.lastCalibration;
    final yawOffset = cal?.forward?.yawOffsetRad ?? 0;
    final gyroBias = cal?.gyroBias;

    _imuSub = imuStream.stream.listen((ImuSample s) {
      final t = clock.now;
      if (t <= 0) return;
      double gz = s.gz;
      if (gyroBias != null) gz -= gyroBias.gzBias;
      if (_lastImuT > 0) {
        final dt = (s.timestamp - _lastImuT).clamp(0.001, 0.2);
        _carYawRad += gz * dt;
        _carYawRad = wrapAngle(_carYawRad);
      }
      _lastImuT = s.timestamp;
      final carYaw = wrapAngle(_carYawRad + yawOffset);

      double speed = 0, headingRad = 0;
      double? lat, lon, alt;
      double gpsAccuracy = 999, gpsAge = 999;
      if (_lastGps != null) {
        speed = _lastGps!.speedMs;
        if (_lastGps!.headingDeg != null) headingRad = degToRad(_lastGps!.headingDeg!);
        lat = _lastGps!.latitude;
        lon = _lastGps!.longitude;
        alt = _lastGps!.altitude;
        gpsAccuracy = _lastGps!.accuracyMeters;
        gpsAge = s.timestamp - _lastGps!.timestamp;
      }
      double headingVel = (speed >= 2 && _lastGps?.headingDeg != null) ? headingRad : carYaw;
      final driftAngle = wrapAngle(carYaw - headingVel);

      double latG = 0, longG = 0;
      final g = (s.ax * s.ax + s.ay * s.ay + s.az * s.az).clamp(0.0, 400.0);
      if (g > 1) {
        final scale = 9.81 / math.sqrt(g);
        latG = (s.ay * scale).clamp(-20.0, 20.0);
        longG = (s.az * scale).clamp(-20.0, 20.0);
      }
      double jerkLat = 0, jerkYaw = 0;
      if (_previousSample != null) {
        final dt = (t - _previousSample!.t).clamp(0.001, 0.2);
        jerkLat = (latG - _previousSample!.latG) / dt;
        jerkYaw = (gz - _previousSample!.yawRate) / dt;
      }
      final conf = computeConfidenceScore(ConfidenceInputs(
        gpsAccuracyMeters: gpsAccuracy,
        speedMs: speed,
        gpsAgeSeconds: gpsAge,
        calibrationConfidence: calibration.lastCalibration?.isMinimal == true ? 0.8 : 0.3,
        hasRecentDropout: false,
      ));
      final sample = TelemetrySample(
        t: t,
        speed: speed,
        heading: headingRad,
        carYaw: carYaw,
        driftAngle: driftAngle,
        latG: latG,
        longG: longG,
        yawRate: gz,
        jerkLat: jerkLat,
        jerkYaw: jerkYaw,
        latitude: lat,
        longitude: lon,
        altitude: alt,
        confidence: conf,
      );
      _previousSample = sample;
      _controller.add(sample);
    });
    _gpsSub = gpsStream.stream.listen((g) => _lastGps = g);
  }

  void stop() {
    _imuSub?.cancel();
    _gpsSub?.cancel();
    _imuSub = null;
    _gpsSub = null;
  }

  void dispose() {
    stop();
    _controller.close();
  }
}
