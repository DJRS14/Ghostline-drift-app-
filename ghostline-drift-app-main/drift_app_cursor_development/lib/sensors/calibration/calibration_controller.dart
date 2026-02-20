import '../imu_stream.dart';
import '../gps_stream.dart';
import 'gravity_alignment.dart';
import 'forward_axis_alignment.dart';
import 'gyro_bias.dart';
import '../../core/math/angle_utils.dart';

class CalibrationData {
  final GravityAlignmentResult? gravity;
  final ForwardAxisAlignmentResult? forward;
  final GyroBiasResult? gyroBias;
  final double integratedYawAtCalEnd;

  const CalibrationData({this.gravity, this.forward, this.gyroBias, this.integratedYawAtCalEnd = 0});
  bool get hasGravity => gravity != null;
  bool get hasForward => forward != null;
  bool get hasGyroBias => gyroBias != null;
  bool get isMinimal => hasGravity;
}

class CalibrationController {
  static const int minStationarySamples = 50;

  final ImuStream imuStream;
  final GpsStream? gpsStream;

  List<ImuSample> _stationaryAcc = [];
  List<ImuSample> _stationaryGyro = [];
  double? _straightSegmentStartYaw, _straightSegmentStartHeadDeg, _straightSegmentEndYaw, _straightSegmentEndHeadDeg;
  double _integratedYaw = 0;
  double _lastGyroT = 0;
  CalibrationData? _lastCalibration;

  CalibrationController({required this.imuStream, this.gpsStream});
  CalibrationData? get lastCalibration => _lastCalibration;

  void startStationary() {
    _stationaryAcc.clear();
    _stationaryGyro.clear();
    _integratedYaw = 0;
    _lastGyroT = 0;
  }

  void onImuSample(ImuSample s) {
    if (_stationaryAcc.length < 500) {
      _stationaryAcc.add(s);
      _stationaryGyro.add(s);
    }
    if (_lastGyroT > 0) _integratedYaw += s.gz * (s.timestamp - _lastGyroT);
    _lastGyroT = s.timestamp;
  }

  CalibrationData stopStationary(double timestamp) {
    if (_stationaryAcc.length < minStationarySamples) return _lastCalibration ?? const CalibrationData();
    final grav = computeGravityAlignment(_stationaryAcc.map((e) => (ax: e.ax, ay: e.ay, az: e.az)).toList(), timestamp);
    final bias = estimateGyroBias(_stationaryGyro.map((e) => (gx: e.gx, gy: e.gy, gz: e.gz)).toList(), timestamp);
    _lastCalibration = CalibrationData(gravity: grav, gyroBias: bias, integratedYawAtCalEnd: wrapAngle(_integratedYaw));
    return _lastCalibration!;
  }

  void startStraightSegment({required double integratedYaw, double? gpsHeadingDeg}) {
    _straightSegmentStartYaw = integratedYaw;
    _straightSegmentStartHeadDeg = gpsHeadingDeg;
  }

  void endStraightSegment({required double integratedYaw, double? gpsHeadingDeg}) {
    _straightSegmentEndYaw = integratedYaw;
    _straightSegmentEndHeadDeg = gpsHeadingDeg;
    if (_straightSegmentStartYaw != null && _straightSegmentStartHeadDeg != null && _straightSegmentEndHeadDeg != null && _straightSegmentEndYaw != null) {
      final forward = computeForwardAxisAlignment(
        integratedYawStart: _straightSegmentStartYaw!,
        integratedYawEnd: _straightSegmentEndYaw!,
        gpsHeadingDegStart: _straightSegmentStartHeadDeg!,
        gpsHeadingDegEnd: _straightSegmentEndHeadDeg!,
        timestamp: DateTime.now().millisecondsSinceEpoch / 1000.0,
      );
      _lastCalibration = CalibrationData(gravity: _lastCalibration?.gravity, forward: forward, gyroBias: _lastCalibration?.gyroBias, integratedYawAtCalEnd: integratedYaw);
    }
  }
}
