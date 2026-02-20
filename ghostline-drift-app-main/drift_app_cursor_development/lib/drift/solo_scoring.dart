import 'dart:math' as math;
import '../core/models/telemetry_sample.dart';
import '../core/math/angle_utils.dart';
import 'drift_detection.dart';

class SoloScoringConfig {
  static const double basePtsPerSec = 10;
  static const double vMin = 8, vMax = 35;
  static const double angleMinRad = 0.1396, angleMaxRad = 0.785;
  static const double jerkMax = 50;
  static const double comboMultiplierMax = 5.0;
  static const double timeBonus3s = 0.2, timeBonus6s = 0.2, timeBonus10s = 0.3;
  static const double speedBonusMedium = 0.2, speedBonusHigh = 0.4;
  static const double transitionBonus = 0.1;
  static const double comboBreakTime = 0.8;
}

class SoloComboState {
  double comboScore = 0, totalScore = 0, comboMultiplier = 1.0, comboTimer = 0;
  int lastDriftDirection = 0, transitionCount = 0;
  bool hasMediumSpeedBonus = false, hasHighSpeedBonus = false;
  double lastTimeBonus = 0;
}

class SoloScoreResult {
  final double totalScore, bestComboScore, longestDriftTime, maxSpeed, maxAngle;
  final int totalTransitions;
  const SoloScoreResult({required this.totalScore, required this.bestComboScore, required this.longestDriftTime, required this.maxSpeed, required this.maxAngle, required this.totalTransitions});
}

SoloComboState initSoloScoring() => SoloComboState();

void _updateTimeMultiplier(SoloComboState state) {
  final t = state.comboTimer;
  if (t >= 10 && state.lastTimeBonus < 10) {
    state.comboMultiplier = (state.comboMultiplier + SoloScoringConfig.timeBonus10s).clamp(1.0, SoloScoringConfig.comboMultiplierMax);
    state.lastTimeBonus = 10;
  } else if (t >= 6 && state.lastTimeBonus < 6) {
    state.comboMultiplier = (state.comboMultiplier + SoloScoringConfig.timeBonus6s).clamp(1.0, SoloScoringConfig.comboMultiplierMax);
    state.lastTimeBonus = 6;
  } else if (t >= 3 && state.lastTimeBonus < 3) {
    state.comboMultiplier = (state.comboMultiplier + SoloScoringConfig.timeBonus3s).clamp(1.0, SoloScoringConfig.comboMultiplierMax);
    state.lastTimeBonus = 3;
  }
}

void _updateSpeedMultiplier(SoloComboState state, double speedNorm) {
  if (speedNorm >= 0.8 && !state.hasHighSpeedBonus) {
    state.comboMultiplier = (state.comboMultiplier + SoloScoringConfig.speedBonusHigh).clamp(1.0, SoloScoringConfig.comboMultiplierMax);
    state.hasHighSpeedBonus = true;
  } else if (speedNorm >= 0.5 && !state.hasMediumSpeedBonus) {
    state.comboMultiplier = (state.comboMultiplier + SoloScoringConfig.speedBonusMedium).clamp(1.0, SoloScoringConfig.comboMultiplierMax);
    state.hasMediumSpeedBonus = true;
  }
}

SoloComboState updateSoloScoring(TelemetrySample sample, SoloComboState state, bool driftActive, double dt, bool isTransition) {
  if (!driftActive) {
    if (state.comboTimer > 0) {
      state.comboTimer = math.max(0, state.comboTimer - dt);
      if (state.comboTimer <= 0) {
        state.comboScore = 0;
        state.comboMultiplier = 1.0;
        state.comboTimer = 0;
        state.hasMediumSpeedBonus = false;
        state.hasHighSpeedBonus = false;
        state.lastTimeBonus = 0;
      }
    }
    return state;
  }
  state.comboTimer += dt;
  final speedNorm = normalize(sample.speed, SoloScoringConfig.vMin, SoloScoringConfig.vMax);
  final angleNorm = normalize(sample.driftAngle.abs(), SoloScoringConfig.angleMinRad, SoloScoringConfig.angleMaxRad);
  final smoothness = math.max(0, 1.0 - (state.comboTimer > 0 ? sample.jerkYaw.abs() : 0) / SoloScoringConfig.jerkMax);
  final angleFactor = 0.3 + 0.7 * angleNorm;
  final speedFactor = 0.3 + 0.7 * speedNorm;
  final styleFactor = 0.4 + 0.6 * smoothness;
  final baseRate = SoloScoringConfig.basePtsPerSec * angleFactor * speedFactor * styleFactor;
  _updateTimeMultiplier(state);
  _updateSpeedMultiplier(state, speedNorm);
  if (isTransition) {
    state.transitionCount++;
    state.comboMultiplier = (state.comboMultiplier + SoloScoringConfig.transitionBonus).clamp(1.0, SoloScoringConfig.comboMultiplierMax);
  }
  final deltaScore = baseRate * state.comboMultiplier * dt;
  state.comboScore += deltaScore;
  state.totalScore += deltaScore;
  state.lastDriftDirection = sample.driftAngle > 0 ? 1 : (sample.driftAngle < 0 ? -1 : 0);
  return state;
}

SoloScoreResult calculateSoloScoreResult(SoloComboState state, List<TelemetrySample> samples) {
  double maxSpeed = 0, maxAngle = 0, longestDrift = 0, driftStart = 0;
  for (final s in samples) {
    if (s.speed > maxSpeed) maxSpeed = s.speed;
    if (s.driftAngle.abs() > maxAngle) maxAngle = s.driftAngle.abs();
    if (s.driftAngle.abs() > DriftThresholds.minDriftAngleRad) {
      if (driftStart == 0) driftStart = s.t;
      longestDrift = math.max(longestDrift, s.t - driftStart);
    } else {
      driftStart = 0;
    }
  }
  return SoloScoreResult(totalScore: state.totalScore, bestComboScore: state.comboScore, longestDriftTime: longestDrift, maxSpeed: maxSpeed, maxAngle: maxAngle, totalTransitions: state.transitionCount);
}
