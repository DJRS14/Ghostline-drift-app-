/**
 * Online Mode Scoring Engine
 * Formula Drift-style 0-100 scoring with Angle, Line, and Style components
 */

import { TelemetrySample } from './telemetry';
import { normalizeAngle } from './telemetry';

export interface TrackConfig {
  id: string;
  name: string;
  startZone: {
    type: 'polygon' | 'circle';
    center?: { lat: number; lon: number };
    radius?: number;
    polygon?: Array<{ lat: number; lon: number }>;
  };
  endZone: {
    type: 'polygon' | 'circle';
    center?: { lat: number; lon: number };
    radius?: number;
    polygon?: Array<{ lat: number; lon: number }>;
  };
  clippingZones: Array<{
    type: 'inner' | 'outer';
    position: { lat: number; lon: number };
    radius: number; // meters
    weight: number; // importance 0-1
  }>;
  idealPath: Array<{ lat: number; lon: number }>;
  targetAngleByPercent?: (s: number) => number; // 0-1 → desired drift angle (rad)
  targetSpeedByPercent?: (s: number) => number; // 0-1 → desired speed (m/s)
}

export interface OnlineScoreBreakdown {
  angleScore: number;  // 0-100
  lineScore: number;   // 0-100
  styleScore: number;  // 0-100
  overall: number;     // 0-100
  events?: {
    spinout: boolean;
    majorStraightening: boolean;
    dnf: boolean; // Did not finish
  };
}

// Scoring constants
const SCORING = {
  ANGLE_TOLERANCE_MAX: degToRad(15), // 15 degrees tolerance
  LINE_TOLERANCE_MAX: 10,            // meters
  CLIP_TOLERANCE: 5,                 // meters
  JERK_MAX: 50,                      // rad/s^2
  MIN_DRIFT_COVERAGE: 0.7,           // 70% of section must be drifting
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculate distance between two lat/lon points (Haversine formula)
 */
function distance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = degToRad(lat2 - lat1);
  const dLon = degToRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(degToRad(lat1)) *
      Math.cos(degToRad(lat2)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Project point onto polyline and get progress parameter s [0,1]
 */
function projectToPath(
  point: { lat: number; lon: number },
  path: Array<{ lat: number; lon: number }>
): { s: number; distance: number } {
  if (path.length < 2) {
    return { s: 0, distance: 0 };
  }

  let minDist = Infinity;
  let minS = 0;
  let totalPathLength = 0;

  // Calculate total path length
  for (let i = 0; i < path.length - 1; i++) {
    totalPathLength += distance(
      path[i].lat,
      path[i].lon,
      path[i + 1].lat,
      path[i + 1].lon
    );
  }

  // Find closest point on path
  let accumulatedLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const segStart = path[i];
    const segEnd = path[i + 1];
    const segLength = distance(segStart.lat, segStart.lon, segEnd.lat, segEnd.lon);

    // Project point onto segment
    const segDist = distance(
      point.lat,
      point.lon,
      segStart.lat,
      segStart.lon
    );
    const segEndDist = distance(
      point.lat,
      point.lon,
      segEnd.lat,
      segEnd.lon
    );

    if (segDist < minDist) {
      minDist = segDist;
      minS = accumulatedLength / totalPathLength;
    }
    if (segEndDist < minDist) {
      minDist = segEndDist;
      minS = (accumulatedLength + segLength) / totalPathLength;
    }

    accumulatedLength += segLength;
  }

  return { s: Math.max(0, Math.min(1, minS)), distance: minDist };
}

/**
 * Check if point is in zone
 */
function isInZone(
  point: { lat: number; lon: number },
  zone: TrackConfig['startZone']
): boolean {
  if (zone.type === 'circle' && zone.center && zone.radius) {
    const dist = distance(point.lat, point.lon, zone.center.lat, zone.center.lon);
    return dist <= zone.radius;
  }
  // Polygon check (simplified - would need proper point-in-polygon algorithm)
  return false;
}

/**
 * Crop samples to section (between start and end zones)
 */
function cropToSection(
  samples: TelemetrySample[],
  track: TrackConfig
): TelemetrySample[] {
  let inSection = false;
  const sectionSamples: TelemetrySample[] = [];

  for (const sample of samples) {
    if (!sample.latitude || !sample.longitude) continue;

    const point = { lat: sample.latitude, lon: sample.longitude };

    if (!inSection && isInZone(point, track.startZone)) {
      inSection = true;
    }

    if (inSection) {
      sectionSamples.push(sample);

      if (isInZone(point, track.endZone)) {
        break; // Reached end zone
      }
    }
  }

  return sectionSamples;
}

/**
 * Add progress parameter s to samples
 */
function addProgressParameter(
  samples: TelemetrySample[],
  idealPath: Array<{ lat: number; lon: number }>
): Array<TelemetrySample & { s: number; distanceToPath: number }> {
  return samples.map((sample) => {
    if (!sample.latitude || !sample.longitude) {
      return { ...sample, s: 0, distanceToPath: 0 };
    }

    const projection = projectToPath(
      { lat: sample.latitude, lon: sample.longitude },
      idealPath
    );

    return {
      ...sample,
      s: projection.s,
      distanceToPath: projection.distance,
    };
  });
}

/**
 * Calculate Angle Score (0-100)
 */
function computeAngleScore(
  samples: Array<TelemetrySample & { s: number }>,
  track: TrackConfig
): number {
  if (samples.length === 0) return 0;

  const { ANGLE_TOLERANCE_MAX, MIN_DRIFT_COVERAGE } = SCORING;
  const driftActiveSamples = samples.filter(
    (s) => Math.abs(s.driftAngle) > 0.1 // Some drift angle
  );

  if (driftActiveSamples.length === 0) return 0;

  const driftCoverage = driftActiveSamples.length / samples.length;

  // Calculate angle scores
  const angleScores: number[] = [];
  for (const sample of driftActiveSamples) {
    const targetAngle = track.targetAngleByPercent
      ? track.targetAngleByPercent(sample.s)
      : Math.PI / 4; // Default 45 degrees

    const diff = Math.abs(Math.abs(sample.driftAngle) - targetAngle);
    const angleScoreLocal = Math.max(0, 1 - diff / ANGLE_TOLERANCE_MAX);
    angleScores.push(angleScoreLocal);
  }

  const meanAngleScore =
    angleScores.reduce((a, b) => a + b, 0) / angleScores.length;

  let rawAngleScore = 100 * meanAngleScore * Math.min(driftCoverage, 1);

  // Penalties
  if (driftCoverage < MIN_DRIFT_COVERAGE) {
    rawAngleScore *= 0.6;
  }

  return Math.max(0, Math.min(100, rawAngleScore));
}

/**
 * Calculate Line Score (0-100)
 */
function computeLineScore(
  samples: Array<TelemetrySample & { s: number; distanceToPath: number }>,
  track: TrackConfig
): number {
  if (samples.length === 0) return 0;

  const { LINE_TOLERANCE_MAX, CLIP_TOLERANCE } = SCORING;

  // Base line score (distance to ideal path)
  const lineScores: number[] = [];
  for (const sample of samples) {
    const lineScoreLocal = Math.max(
      0,
      1 - sample.distanceToPath / LINE_TOLERANCE_MAX
    );
    lineScores.push(lineScoreLocal);
  }

  const baseLineScore =
    (lineScores.reduce((a, b) => a + b, 0) / lineScores.length) * 100;

  // Clipping zone scores
  let weightedClipScore = 0;
  let totalClipWeight = 0;

  for (const clipZone of track.clippingZones) {
    let minDistance = Infinity;
    for (const sample of samples) {
      if (!sample.latitude || !sample.longitude) continue;

      const dist = distance(
        sample.latitude,
        sample.longitude,
        clipZone.position.lat,
        clipZone.position.lon
      );
      minDistance = Math.min(minDistance, dist);
    }

    const clipScore = Math.max(0, 1 - minDistance / CLIP_TOLERANCE);
    weightedClipScore += clipScore * clipZone.weight;
    totalClipWeight += clipZone.weight;
  }

  const clipComposite =
    totalClipWeight > 0 ? (weightedClipScore / totalClipWeight) * 100 : 0;

  // Combine base line and clipping scores
  let lineScore = 0.6 * baseLineScore + 0.4 * clipComposite;

  // Penalties
  const maxDistance = Math.max(...samples.map((s) => s.distanceToPath));
  if (maxDistance > LINE_TOLERANCE_MAX * 2) {
    lineScore = Math.min(lineScore, 60); // Cap for going off track
  }

  return Math.max(0, Math.min(100, lineScore));
}

/**
 * Calculate Style Score (0-100)
 */
function computeStyleScore(
  samples: Array<TelemetrySample & { s: number }>,
  track: TrackConfig
): number {
  if (samples.length === 0) return 0;

  const { JERK_MAX } = SCORING;

  // Entry commitment (first few seconds)
  const entrySamples = samples.slice(0, Math.min(30, samples.length)); // First ~0.3s at 100Hz
  let entryCommitment = 0;
  if (entrySamples.length > 0) {
    const maxLongG = Math.max(...entrySamples.map((s) => Math.abs(s.longG)));
    const maxYawRate = Math.max(...entrySamples.map((s) => Math.abs(s.yawRate)));
    const initialAngle = Math.abs(entrySamples[0]?.driftAngle || 0);

    entryCommitment = Math.min(
      1,
      (maxLongG / 10) * 0.4 + (maxYawRate / 10) * 0.3 + (initialAngle / Math.PI) * 0.3
    );
  }

  // Speed maintenance
  const initialSpeed = samples[0]?.speed || 0;
  let speedMaintenance = 1;
  if (initialSpeed > 0) {
    const avgSpeed =
      samples.reduce((sum, s) => sum + s.speed, 0) / samples.length;
    speedMaintenance = Math.min(1, avgSpeed / initialSpeed);
  }

  // Transition quality
  let transitionCount = 0;
  let lastDirection = 0;
  for (const sample of samples) {
    const direction = Math.sign(sample.driftAngle);
    if (direction !== 0 && direction !== lastDirection && lastDirection !== 0) {
      if (Math.abs(sample.driftAngle) > 0.1 && Math.abs(sample.yawRate) > 0.5) {
        transitionCount++;
      }
    }
    lastDirection = direction;
  }

  const transitionQuality = Math.min(1, transitionCount / 10); // Normalize to 10 transitions

  // Smoothness
  const jerkValues = samples.map((s) => Math.abs(s.jerkYaw));
  const avgJerk = jerkValues.reduce((a, b) => a + b, 0) / jerkValues.length;
  const smoothness = Math.max(0, 1 - avgJerk / JERK_MAX);

  // Combine components
  const styleScore =
    100 *
    (0.3 * entryCommitment +
      0.3 * speedMaintenance +
      0.3 * transitionQuality +
      0.1 * smoothness);

  return Math.max(0, Math.min(100, styleScore));
}

/**
 * Detect spinout
 */
function detectSpinout(samples: TelemetrySample[]): boolean {
  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1];
    const curr = samples[i];
    const dt = curr.t - prev.t;

    if (dt > 0) {
      const yawDelta = Math.abs(normalizeAngle(curr.carYaw - prev.carYaw));
      const speedDrop = prev.speed > curr.speed + 5;

      if (yawDelta > degToRad(100) && speedDrop) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Detect major straightening
 */
function detectMajorStraightening(
  samples: TelemetrySample[],
  track: TrackConfig
): boolean {
  const keySectionStart = Math.floor(samples.length * 0.3); // Middle 40% of run
  const keySectionEnd = Math.floor(samples.length * 0.7);
  const keySection = samples.slice(keySectionStart, keySectionEnd);

  let straightTime = 0;
  for (const sample of keySection) {
    if (Math.abs(sample.driftAngle) < degToRad(5)) {
      straightTime += 0.01; // Assuming ~100Hz
    } else {
      straightTime = 0;
    }

    if (straightTime > 1.0) {
      // More than 1 second straight in key section
      return true;
    }
  }

  return false;
}

/**
 * Main scoring function for Online Mode
 */
export function scoreOnlineRun(
  runTelemetry: TelemetrySample[],
  track: TrackConfig
): OnlineScoreBreakdown {
  // Crop to section
  const sectionSamples = cropToSection(runTelemetry, track);

  if (sectionSamples.length === 0) {
    return {
      angleScore: 0,
      lineScore: 0,
      styleScore: 0,
      overall: 0,
      events: { spinout: false, majorStraightening: false, dnf: true },
    };
  }

  // Add progress parameter
  const withS = addProgressParameter(sectionSamples, track.idealPath);

  // Calculate component scores
  const angleScore = computeAngleScore(withS, track);
  const lineScore = computeLineScore(withS, track);
  const styleScore = computeStyleScore(withS, track);

  // Detect events
  const spinout = detectSpinout(sectionSamples);
  const majorStraightening = detectMajorStraightening(sectionSamples, track);
  const dnf = sectionSamples.length < runTelemetry.length * 0.5; // Less than 50% of run

  // Calculate overall score
  let overall = 0.4 * angleScore + 0.3 * lineScore + 0.3 * styleScore;

  // Apply penalties
  if (spinout) {
    overall *= 0.5;
  }
  if (majorStraightening) {
    overall *= 0.7;
  }
  if (dnf) {
    overall *= 0.5;
  }

  overall = Math.max(0, Math.min(100, overall));

  return {
    angleScore: Math.round(angleScore),
    lineScore: Math.round(lineScore),
    styleScore: Math.round(styleScore),
    overall: Math.round(overall),
    events: {
      spinout,
      majorStraightening,
      dnf,
    },
  };
}










