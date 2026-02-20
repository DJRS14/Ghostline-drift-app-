import '../core/models/telemetry_sample.dart';
import '../core/math/angle_utils.dart';

class DriftThresholds {
  static const double minSpeedForRun = 8;
  static const double minDriftAngleRad = 0.1396;
  static const double driftEndAngleRad = 0.0698;
  static const double driftEndSpeed = 4;
  static const double minLatG = 0.5;
  static const double transitionMinAngleRad = 0.1745;
  static const double transitionMinYawRateRad = 0.698;
  static const double straightMotionTime = 2.0;
}

enum RunState { idle, armed, running, summary }

class DriftState {
  bool isActive = false;
  double activeFor = 0;
  double lastActiveTime = 0;
  int lastDirection = 0;
}

class RunDetectionState {
  RunState state = RunState.idle;
  final DriftState driftState = DriftState();
  double? runStartTime;
  double lastSampleTime = 0;
  double lastSpeed = 0;
  double lastYaw = 0;
  double? straightMotionStart;
  bool spinoutDetected = false;
}

RunDetectionState initDriftDetection() => RunDetectionState();

bool updateDriftActive(TelemetrySample sample, RunDetectionState det, double dt) {
  final speedOk = sample.speed > DriftThresholds.minSpeedForRun;
  final angleOk = sample.driftAngle.abs() > DriftThresholds.minDriftAngleRad;
  final latGok = sample.latG.abs() > DriftThresholds.minLatG;
  final isActive = speedOk && angleOk && latGok;
  if (isActive) {
    det.driftState.activeFor += dt;
    det.driftState.lastActiveTime = sample.t;
    det.driftState.isActive = true;
    det.driftState.lastDirection = sample.driftAngle > 0 ? 1 : (sample.driftAngle < 0 ? -1 : 0);
  } else {
    det.driftState.activeFor = 0;
    det.driftState.isActive = false;
  }
  return isActive;
}

bool shouldStartRun(TelemetrySample sample, RunDetectionState det, bool driftActive) {
  if (det.state == RunState.running || det.state == RunState.summary) return false;
  return sample.speed > DriftThresholds.minSpeedForRun && driftActive && sample.driftAngle.abs() > DriftThresholds.minDriftAngleRad;
}

bool shouldEndRun(TelemetrySample sample, RunDetectionState det, double now) {
  if (det.state != RunState.running) return false;
  if (sample.driftAngle.abs() < DriftThresholds.driftEndAngleRad && sample.speed < DriftThresholds.driftEndSpeed) {
    if (det.straightMotionStart == null) det.straightMotionStart = now;
    if (now - det.straightMotionStart! > DriftThresholds.straightMotionTime) return true;
  } else {
    det.straightMotionStart = null;
  }
  return false;
}

bool detectTransition(TelemetrySample sample, RunDetectionState det) {
  final currentDir = sample.driftAngle > 0 ? 1 : (sample.driftAngle < 0 ? -1 : 0);
  final directionChanged = currentDir != 0 && det.driftState.lastDirection != 0 && currentDir != det.driftState.lastDirection;
  final angleOk = sample.driftAngle.abs() > DriftThresholds.transitionMinAngleRad;
  final yawRateOk = sample.yawRate.abs() > DriftThresholds.transitionMinYawRateRad;
  final speedOk = sample.speed > DriftThresholds.minSpeedForRun;
  if (directionChanged && angleOk && yawRateOk && speedOk) {
    det.lastYaw = sample.carYaw;
    return true;
  }
  det.lastYaw = sample.carYaw;
  det.driftState.lastDirection = currentDir;
  return false;
}
