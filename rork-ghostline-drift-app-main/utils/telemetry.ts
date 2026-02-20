/**
 * Core telemetry data models and processing utilities
 * Based on GHOSTLINE drift telemetry requirements
 */

export interface TelemetrySample {
  t: number;           // seconds from session start
  speed: number;       // m/s
  heading: number;     // rad (direction of motion from GPS)
  carYaw: number;      // rad (car body yaw from IMU)
  driftAngle: number;  // rad (approximate slip angle)
  latG: number;        // m/s^2 (lateral acceleration in car frame)
  longG: number;       // m/s^2 (longitudinal acceleration)
  yawRate: number;     // rad/s
  jerkLat: number;     // m/s^3
  jerkYaw: number;     // rad/s^2
  latitude?: number;
  longitude?: number;
  altitude?: number;
}

export interface RawSensorData {
  accelerometer: { x: number; y: number; z: number };
  gyroscope: { x: number; y: number; z: number };
  magnetometer?: { x: number; y: number; z: number };
  location?: {
    latitude: number;
    longitude: number;
    altitude: number;
    speed: number; // m/s
    heading: number; // degrees
  };
}

export interface CalibrationData {
  deviceToCarTransform: {
    // Simple calibration: store reference orientation
    referenceYaw: number;
    referencePitch: number;
    referenceRoll: number;
    timestamp: number;
  };
}

/**
 * Normalize angle to [-π, π]
 */
export function normalizeAngle(angle: number): number {
  while (angle > Math.PI) angle -= 2 * Math.PI;
  while (angle < -Math.PI) angle += 2 * Math.PI;
  return angle;
}

/**
 * Convert degrees to radians
 */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Convert radians to degrees
 */
export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Convert m/s to mph
 */
export function msToMph(ms: number): number {
  return ms * 2.23694;
}

/**
 * Convert mph to m/s
 */
export function mphToMs(mph: number): number {
  return mph / 2.23694;
}

/**
 * Process raw sensor data into telemetry sample
 */
export function processTelemetrySample(
  rawData: RawSensorData,
  calibration: CalibrationData | null,
  previousSample: TelemetrySample | null,
  timestamp: number
): TelemetrySample {
  const { accelerometer, gyroscope, location } = rawData;

  // Get speed from GPS (preferred) or estimate from acceleration
  let speed = 0;
  let heading = 0;
  if (location) {
    speed = location.speed || 0;
    heading = degToRad(location.heading || 0);
  } else if (previousSample) {
    // Fallback: integrate acceleration (less accurate)
    speed = previousSample.speed;
  }

  // Calculate G-force magnitude
  const gForce = Math.sqrt(
    accelerometer.x ** 2 + accelerometer.y ** 2 + accelerometer.z ** 2
  );

  // Remove gravity component (assuming device is mounted with Z up)
  // This is simplified - in production, you'd use the calibration transform
  const gravity = 9.81;
  const latG = Math.sqrt(accelerometer.x ** 2 + accelerometer.y ** 2) - (gForce > gravity ? gravity : 0);
  const longG = accelerometer.z - (gForce > gravity ? gravity : 0);

  // Calculate orientation angles
  const pitch = Math.atan2(accelerometer.y, Math.sqrt(accelerometer.x ** 2 + accelerometer.z ** 2));
  const roll = Math.atan2(-accelerometer.x, accelerometer.z);
  
  // Car yaw from gyroscope (integrated)
  let carYaw = 0;
  if (previousSample) {
    const dt = timestamp - previousSample.t;
    carYaw = previousSample.carYaw + gyroscope.z * dt;
  } else if (calibration) {
    carYaw = calibration.deviceToCarTransform.referenceYaw;
  }

  // Apply calibration offset if available
  if (calibration) {
    carYaw -= calibration.deviceToCarTransform.referenceYaw;
  }

  // Calculate drift angle (slip angle)
  // driftAngle = carYaw - heading (direction of motion)
  const driftAngle = normalizeAngle(carYaw - heading);

  // Yaw rate from gyroscope
  const yawRate = gyroscope.z;

  // Calculate jerk (derivative of acceleration)
  let jerkLat = 0;
  let jerkYaw = 0;
  if (previousSample) {
    const dt = Math.max(timestamp - previousSample.t, 0.001); // Avoid division by zero
    jerkLat = (latG - previousSample.latG) / dt;
    jerkYaw = (yawRate - previousSample.yawRate) / dt;
  }

  return {
    t: timestamp,
    speed,
    heading,
    carYaw: normalizeAngle(carYaw),
    driftAngle,
    latG,
    longG,
    yawRate,
    jerkLat,
    jerkYaw,
    latitude: location?.latitude,
    longitude: location?.longitude,
    altitude: location?.altitude,
  };
}

/**
 * Create initial calibration from current sensor state
 */
export function createCalibration(rawData: RawSensorData): CalibrationData {
  const { accelerometer, gyroscope } = rawData;

  const pitch = Math.atan2(accelerometer.y, Math.sqrt(accelerometer.x ** 2 + accelerometer.z ** 2));
  const roll = Math.atan2(-accelerometer.x, accelerometer.z);
  const yaw = 0; // Assume car is pointing forward at calibration

  return {
    deviceToCarTransform: {
      referenceYaw: yaw,
      referencePitch: pitch,
      referenceRoll: roll,
      timestamp: Date.now(),
    },
  };
}










