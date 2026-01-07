/**
 * Drift detection logic
 * Determines when drift is active, when runs start/end
 */

import { TelemetrySample } from './telemetry';
import { normalizeAngle } from './telemetry';

// Thresholds (tunable constants)
export const DRIFT_THRESHOLDS = {
  MIN_SPEED_FOR_RUN: 8,        // m/s (~18 mph)
  MIN_DRIFT_ANGLE: degToRad(8), // 8 degrees in radians
  MIN_DRIFT_TIME_TO_CONFIRM: 0.4, // seconds
  DRIFT_END_ANGLE: degToRad(4), // 4 degrees
  DRIFT_END_SPEED: 4,           // m/s (~9 mph)
  SPINOUT_ANGLE_DELTA: degToRad(100), // 100 degrees rapid yaw change
  TRANSITION_MIN_ANGLE: degToRad(10),
  TRANSITION_MIN_YAWRATE: degToRad(40), // 40 deg/s
  STRAIGHT_MOTION_TIME: 2.0,   // seconds of straight motion to end run
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export enum RunState {
  IDLE = 'IDLE',
  ARMED = 'ARMED',
  RUNNING = 'RUNNING',
  SUMMARY = 'SUMMARY',
}

export interface DriftState {
  isActive: boolean;
  activeFor: number; // seconds
  lastActiveTime: number;
  lastDirection: number; // -1 = left, +1 = right, 0 = none
}

export interface RunDetectionState {
  state: RunState;
  driftState: DriftState;
  runStartTime: number | null;
  lastSampleTime: number;
  lastSpeed: number;
  lastYaw: number;
  straightMotionStart: number | null;
  spinoutDetected: boolean;
}

/**
 * Initialize drift detection state
 */
export function initDriftDetection(): RunDetectionState {
  return {
    state: RunState.IDLE,
    driftState: {
      isActive: false,
      activeFor: 0,
      lastActiveTime: 0,
      lastDirection: 0,
    },
    runStartTime: null,
    lastSampleTime: 0,
    lastSpeed: 0,
    lastYaw: 0,
    straightMotionStart: null,
    spinoutDetected: false,
  };
}

/**
 * Check if drift is currently active based on sample
 */
export function updateDriftActive(
  sample: TelemetrySample,
  detectionState: RunDetectionState,
  dt: number
): boolean {
  const { MIN_SPEED_FOR_RUN, MIN_DRIFT_ANGLE } = DRIFT_THRESHOLDS;
  
  const speedOk = sample.speed > MIN_SPEED_FOR_RUN;
  const angleOk = Math.abs(sample.driftAngle) > MIN_DRIFT_ANGLE;
  const latGok = Math.abs(sample.latG) > 0.5; // Some lateral G required

  const isActive = speedOk && angleOk && latGok;

  if (isActive) {
    detectionState.driftState.activeFor += dt;
    detectionState.driftState.lastActiveTime = sample.t;
    detectionState.driftState.isActive = true;
    
  // Update direction
  detectionState.driftState.lastDirection = sample.driftAngle > 0 ? 1 : sample.driftAngle < 0 ? -1 : 0;
  } else {
    // Reset if drift conditions not met
    detectionState.driftState.activeFor = 0;
    detectionState.driftState.isActive = false;
  }

  return isActive;
}

/**
 * Check if point is in zone (GPS-based)
 */
export function isInZone(
  point: { lat: number; lon: number },
  zone: { type: 'polygon' | 'circle'; center?: { lat: number; lon: number }; radius?: number; polygon?: Array<{ lat: number; lon: number }> }
): boolean {
  if (zone.type === 'circle' && zone.center && zone.radius) {
    // Calculate distance in meters using Haversine formula
    const R = 6371000; // Earth radius in meters
    const dLat = (point.lat - zone.center.lat) * Math.PI / 180;
    const dLon = (point.lon - zone.center.lon) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(zone.center.lat * Math.PI / 180) * Math.cos(point.lat * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance <= zone.radius;
  }
  // Polygon check would go here (simplified for now)
  return false;
}

/**
 * Check if run should start (auto mode)
 * Supports both drift-based and GPS-based (layout) start detection
 */
export function shouldStartRun(
  sample: TelemetrySample,
  detectionState: RunDetectionState,
  trackConfig?: { startZone: { type: 'polygon' | 'circle'; center?: { lat: number; lon: number }; radius?: number; polygon?: Array<{ lat: number; lon: number }> } }
): boolean {
  if (detectionState.state !== RunState.ARMED) {
    return false;
  }

  // GPS-based start zone detection (for layouts with auto-start mode)
  if (trackConfig && sample.latitude && sample.longitude) {
    const point = { lat: sample.latitude, lon: sample.longitude };
    if (isInZone(point, trackConfig.startZone)) {
      // In start zone - check if we have minimum speed/angle to start
      const { MIN_SPEED_FOR_RUN, MIN_DRIFT_ANGLE } = DRIFT_THRESHOLDS;
      if (sample.speed > MIN_SPEED_FOR_RUN && Math.abs(sample.driftAngle) > MIN_DRIFT_ANGLE) {
        return true;
      }
    }
  }

  // Fallback to drift-based detection
  const { MIN_DRIFT_TIME_TO_CONFIRM } = DRIFT_THRESHOLDS;
  
  return (
    detectionState.driftState.isActive &&
    detectionState.driftState.activeFor >= MIN_DRIFT_TIME_TO_CONFIRM
  );
}

/**
 * Check if run should end
 * Supports both drift-based and GPS-based (layout) end detection
 */
export function shouldEndRun(
  sample: TelemetrySample,
  detectionState: RunDetectionState,
  dt: number,
  trackConfig?: { endZone: { type: 'polygon' | 'circle'; center?: { lat: number; lon: number }; radius?: number; polygon?: Array<{ lat: number; lon: number }> } }
): boolean {
  if (detectionState.state !== RunState.RUNNING) {
    return false;
  }

  // GPS-based end zone detection (for layouts with auto-start mode)
  if (trackConfig && sample.latitude && sample.longitude) {
    const point = { lat: sample.latitude, lon: sample.longitude };
    if (isInZone(point, trackConfig.endZone)) {
      // In finish zone - end the run
      return true;
    }
  }

  const { DRIFT_END_SPEED, DRIFT_END_ANGLE, STRAIGHT_MOTION_TIME } = DRIFT_THRESHOLDS;

  // Check speed
  if (sample.speed < DRIFT_END_SPEED) {
    return true;
  }

  // Check angle (straightening)
  if (Math.abs(sample.driftAngle) < DRIFT_END_ANGLE) {
    if (detectionState.straightMotionStart === null) {
      detectionState.straightMotionStart = sample.t;
    } else if (sample.t - detectionState.straightMotionStart > STRAIGHT_MOTION_TIME) {
      return true;
    }
  } else {
    detectionState.straightMotionStart = null;
  }

  // Check for spinout
  if (detectSpinout(sample, detectionState, dt)) {
    detectionState.spinoutDetected = true;
    return true;
  }

  return false;
}

/**
 * Detect spinout (rapid yaw change + speed drop)
 */
export function detectSpinout(
  sample: TelemetrySample,
  detectionState: RunDetectionState,
  dt: number
): boolean {
  if (dt === 0 || detectionState.lastYaw === 0) {
    detectionState.lastYaw = sample.carYaw;
    return false;
  }

  const yawDelta = Math.abs(normalizeAngle(sample.carYaw - detectionState.lastYaw));
  const speedDrop = detectionState.lastSpeed > sample.speed + 5; // Significant speed drop

  detectionState.lastYaw = sample.carYaw;
  detectionState.lastSpeed = sample.speed;

  return yawDelta > DRIFT_THRESHOLDS.SPINOUT_ANGLE_DELTA && speedDrop;
}

/**
 * Detect transition (left ↔ right direction change)
 */
export function detectTransition(
  sample: TelemetrySample,
  detectionState: RunDetectionState
): boolean {
  const { TRANSITION_MIN_ANGLE, TRANSITION_MIN_YAWRATE } = DRIFT_THRESHOLDS;

  const currentDirection = sample.driftAngle > 0 ? 1 : sample.driftAngle < 0 ? -1 : 0;
  const directionChanged = 
    detectionState.driftState.lastDirection !== 0 &&
    currentDirection !== 0 &&
    currentDirection !== detectionState.driftState.lastDirection;

  const angleOk = Math.abs(sample.driftAngle) > TRANSITION_MIN_ANGLE;
  const yawRateOk = Math.abs(sample.yawRate) > TRANSITION_MIN_YAWRATE;
  const speedOk = sample.speed > DRIFT_THRESHOLDS.MIN_SPEED_FOR_RUN;

  return directionChanged && angleOk && yawRateOk && speedOk;
}

