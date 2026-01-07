/**
 * Solo Mode Scoring Engine
 * Forza-style infinite combo scoring system
 */

import { TelemetrySample } from './telemetry';
import { DRIFT_THRESHOLDS } from './driftDetection';

// Scoring constants
export const SOLO_SCORING = {
  BASE_PTS_PER_SEC: 10,
  V_MIN: 8,        // m/s
  V_MAX: 35,       // m/s
  ANGLE_MIN: degToRad(8),   // 8 degrees
  ANGLE_MAX: degToRad(45),  // 45 degrees
  JERK_MAX: 50,   // rad/s^2
  COMBO_MULTIPLIER_MAX: 5.0,
  TIME_BONUS_3S: 0.2,
  TIME_BONUS_6S: 0.2,
  TIME_BONUS_10S: 0.3,
  SPEED_BONUS_MEDIUM: 0.2,  // 40-60 mph range
  SPEED_BONUS_HIGH: 0.4,    // 60-80 mph range
  TRANSITION_BONUS: 0.1,
  COMBO_BREAK_TIME: 0.8,    // seconds of no drift to break combo
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export interface SoloComboState {
  comboScore: number;
  totalScore: number;
  comboMultiplier: number;
  comboTimer: number;
  lastDriftDirection: number;
  transitionCount: number;
  hasMediumSpeedBonus: boolean;
  hasHighSpeedBonus: boolean;
  lastTimeBonus: number; // Last time threshold crossed (3s, 6s, 10s, etc.)
}

export interface SoloScoreResult {
  totalScore: number;
  bestComboScore: number;
  longestDriftTime: number;
  maxSpeed: number;
  maxAngle: number;
  totalTransitions: number;
  comboMultiplier: number;
}

/**
 * Initialize solo scoring state
 */
export function initSoloScoring(): SoloComboState {
  return {
    comboScore: 0,
    totalScore: 0,
    comboMultiplier: 1.0,
    comboTimer: 0,
    lastDriftDirection: 0,
    transitionCount: 0,
    hasMediumSpeedBonus: false,
    hasHighSpeedBonus: false,
    lastTimeBonus: 0,
  };
}

/**
 * Update solo scoring for a single frame
 */
export function updateSoloScoring(
  sample: TelemetrySample,
  comboState: SoloComboState,
  driftActive: boolean,
  dt: number,
  isTransition: boolean
): SoloComboState {
  if (!driftActive) {
    // Check for combo break
    if (comboState.comboTimer > 0) {
      comboState.comboTimer = Math.max(0, comboState.comboTimer - dt);
      if (comboState.comboTimer <= 0) {
        // Combo broken
        comboState.comboScore = 0;
        comboState.comboMultiplier = 1.0;
        comboState.comboTimer = 0;
        comboState.hasMediumSpeedBonus = false;
        comboState.hasHighSpeedBonus = false;
        comboState.lastTimeBonus = 0;
      }
    }
    return comboState;
  }

  // Update combo timer
  comboState.comboTimer += dt;

  // Normalize speed and angle
  const speedNorm = normalize(
    sample.speed,
    SOLO_SCORING.V_MIN,
    SOLO_SCORING.V_MAX
  );
  const angleNorm = normalize(
    Math.abs(sample.driftAngle),
    SOLO_SCORING.ANGLE_MIN,
    SOLO_SCORING.ANGLE_MAX
  );

  // Calculate smoothness/style factor
  const smoothnessIndex = Math.max(
    0,
    1.0 - Math.abs(comboState.comboTimer > 0 ? sample.jerkYaw : 0) / SOLO_SCORING.JERK_MAX
  );

  // Base score factors
  const angleFactor = 0.3 + 0.7 * angleNorm;
  const speedFactor = 0.3 + 0.7 * speedNorm;
  const styleFactor = 0.4 + 0.6 * smoothnessIndex;

  // Base score rate (points per second)
  const baseRate =
    SOLO_SCORING.BASE_PTS_PER_SEC * angleFactor * speedFactor * styleFactor;

  // Update multipliers
  updateTimeMultiplier(comboState);
  updateSpeedMultiplier(comboState, speedNorm);
  if (isTransition) {
    updateTransitionMultiplier(comboState);
  }

  // Apply scoring
  const deltaScore = baseRate * comboState.comboMultiplier * dt;
  comboState.comboScore += deltaScore;
  comboState.totalScore += deltaScore;

  // Update direction
  comboState.lastDriftDirection = sample.driftAngle > 0 ? 1 : sample.driftAngle < 0 ? -1 : 0;

  return comboState;
}

/**
 * Update time-based multiplier bonuses
 */
function updateTimeMultiplier(state: SoloComboState): void {
  const { TIME_BONUS_3S, TIME_BONUS_6S, TIME_BONUS_10S, COMBO_MULTIPLIER_MAX } = SOLO_SCORING;

  if (state.comboTimer >= 3 && state.lastTimeBonus < 3) {
    state.comboMultiplier = Math.min(
      state.comboMultiplier + TIME_BONUS_3S,
      COMBO_MULTIPLIER_MAX
    );
    state.lastTimeBonus = 3;
  } else if (state.comboTimer >= 6 && state.lastTimeBonus < 6) {
    state.comboMultiplier = Math.min(
      state.comboMultiplier + TIME_BONUS_6S,
      COMBO_MULTIPLIER_MAX
    );
    state.lastTimeBonus = 6;
  } else if (state.comboTimer >= 10 && state.lastTimeBonus < 10) {
    state.comboMultiplier = Math.min(
      state.comboMultiplier + TIME_BONUS_10S,
      COMBO_MULTIPLIER_MAX
    );
    state.lastTimeBonus = 10;
  }
}

/**
 * Update speed-based multiplier bonuses
 */
function updateSpeedMultiplier(state: SoloComboState, speedNorm: number): void {
  const { SPEED_BONUS_MEDIUM, SPEED_BONUS_HIGH, COMBO_MULTIPLIER_MAX } = SOLO_SCORING;

  if (!state.hasMediumSpeedBonus && speedNorm > 0.5) {
    state.comboMultiplier = Math.min(
      state.comboMultiplier + SPEED_BONUS_MEDIUM,
      COMBO_MULTIPLIER_MAX
    );
    state.hasMediumSpeedBonus = true;
  }

  if (!state.hasHighSpeedBonus && speedNorm > 0.75) {
    state.comboMultiplier = Math.min(
      state.comboMultiplier + SPEED_BONUS_HIGH,
      COMBO_MULTIPLIER_MAX
    );
    state.hasHighSpeedBonus = true;
  }
}

/**
 * Update transition-based multiplier
 */
function updateTransitionMultiplier(state: SoloComboState): void {
  const { TRANSITION_BONUS, COMBO_MULTIPLIER_MAX } = SOLO_SCORING;

  state.transitionCount += 1;
  state.comboMultiplier = Math.min(
    state.comboMultiplier + TRANSITION_BONUS,
    COMBO_MULTIPLIER_MAX
  );
}

/**
 * Normalize value to [0, 1] range
 */
function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Calculate final solo score result from run
 */
export function calculateSoloScoreResult(
  comboState: SoloComboState,
  samples: TelemetrySample[]
): SoloScoreResult {
  let maxSpeed = 0;
  let maxAngle = 0;
  let longestDriftTime = 0;
  let currentDriftTime = 0;
  let bestComboScore = comboState.comboScore;

  for (const sample of samples) {
    maxSpeed = Math.max(maxSpeed, sample.speed);
    maxAngle = Math.max(maxAngle, Math.abs(sample.driftAngle));

    // Track longest continuous drift
    if (Math.abs(sample.driftAngle) > DRIFT_THRESHOLDS.MIN_DRIFT_ANGLE) {
      currentDriftTime += 0.01; // Assuming ~100Hz sampling
      longestDriftTime = Math.max(longestDriftTime, currentDriftTime);
    } else {
      currentDriftTime = 0;
    }
  }

  return {
    totalScore: comboState.totalScore,
    bestComboScore,
    longestDriftTime,
    maxSpeed,
    maxAngle,
    totalTransitions: comboState.transitionCount,
    comboMultiplier: comboState.comboMultiplier,
  };
}

