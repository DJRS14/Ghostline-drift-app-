/**
 * Hook for managing telemetry recording and scoring
 * Integrates sensor data, drift detection, and scoring engines
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { Accelerometer, Gyroscope, Magnetometer } from 'expo-sensors';
import {
  TelemetrySample,
  RawSensorData,
  CalibrationData,
  processTelemetrySample,
  createCalibration,
} from '@/utils/telemetry';
import {
  RunState,
  initDriftDetection,
  updateDriftActive,
  shouldStartRun,
  shouldEndRun,
  detectTransition,
  isInZone,
} from '@/utils/driftDetection';
import {
  SoloComboState,
  initSoloScoring,
  updateSoloScoring,
  calculateSoloScoreResult,
} from '@/utils/soloScoring';
import { scoreOnlineRun, TrackConfig } from '@/utils/onlineScoring';

export type RecordingMode = 'auto' | 'manual';
export type ScoringMode = 'solo' | 'online' | 'battle' | 'tandem';

export interface RunResult {
  id: string;
  mode: ScoringMode;
  samples: TelemetrySample[];
  startTime: number;
  endTime: number;
  duration: number;
  soloScore?: {
    totalScore: number;
    bestComboScore: number;
    longestDriftTime: number;
    maxSpeed: number;
    maxAngle: number;
    totalTransitions: number;
  };
  onlineScore?: {
    angleScore: number;
    lineScore: number;
    styleScore: number;
    overall: number;
  };
  location?: {
    latitude: number;
    longitude: number;
  };
  videoUri?: string; // URI of recorded video file (for camera overlay recordings)
}

export function useTelemetryRecording(
  mode: ScoringMode,
  recordingMode: RecordingMode = 'manual',
  trackConfig?: TrackConfig
) {
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [calibration, setCalibration] = useState<CalibrationData | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [runState, setRunState] = useState<RunState>(RunState.IDLE);
  const [currentTelemetry, setCurrentTelemetry] = useState<TelemetrySample | null>(null);
  const [samples, setSamples] = useState<TelemetrySample[]>([]);
  
  // Zone status for auto-start mode
  const [zoneStatus, setZoneStatus] = useState<'none' | 'approaching_start' | 'in_start' | 'in_finish'>('none');
  
  // Scoring states - use lazy initialization to avoid calling functions during hook initialization
  const [soloComboState, setSoloComboState] = useState<SoloComboState>(() => initSoloScoring());
  const [currentScore, setCurrentScore] = useState(0);
  const [comboMultiplier, setComboMultiplier] = useState(1.0);
  
  // Detection state - initialize directly (initDriftDetection is a pure function)
  const detectionStateRef = useRef(initDriftDetection());
  const lastSampleTimeRef = useRef<number>(0);
  const previousSampleRef = useRef<TelemetrySample | null>(null);
  
  // Sensor subscriptions
  const subscriptionsRef = useRef<Array<{ remove: () => void }>>([]);
  
  // Location data ref for merging with sensor data
  const locationDataRef = useRef<Location.LocationObject | null>(null);
  // Track GPS status for signal loss detection
  const [gpsStatus, setGpsStatus] = useState<'active' | 'lost' | 'resumed'>('active');
  const lastGpsUpdateRef = useRef<number>(Date.now());
  
  // Gyro data ref for merging with accelerometer data
  const gyroDataRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });

  // Initialize sensors
  useEffect(() => {
    if (Platform.OS === 'web') {
      // Mock data for web
      return;
    }

    Accelerometer.setUpdateInterval(10); // 100Hz
    Gyroscope.setUpdateInterval(10);
    Magnetometer.setUpdateInterval(10);

    return () => {
      subscriptionsRef.current.forEach((sub) => {
        if (sub && typeof sub.remove === 'function') {
          sub.remove();
        }
      });
      subscriptionsRef.current = [];
      Accelerometer.removeAllListeners();
      Gyroscope.removeAllListeners();
      Magnetometer.removeAllListeners();
    };
  }, []);

  // Request location permissions
  useEffect(() => {
    const requestLocationPermission = async () => {
      try {
        if (Platform.OS === 'web') {
          return; // No location permissions needed on web
        }
        
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Location permission not granted:', status);
        }
      } catch (error) {
        console.error('Failed to request location permission:', error);
      }
    };
    
    requestLocationPermission();
  }, []);

  // Handle calibration
  const handleCalibrate = useCallback(async () => {
    try {
      if (Platform.OS === 'web') {
        setIsCalibrated(true);
        return;
      }

      // Get current sensor reading for calibration
      // expo-sensors doesn't have getData(), so we use a one-time listener
      return new Promise<void>((resolve, reject) => {
        let accelData: any = null;
        let resolved = false;
        
        // Create a one-time listener
        const tempListener = Accelerometer.addListener((data) => {
          if (!resolved && data && typeof data.x === 'number') {
            accelData = data;
            resolved = true;
            tempListener.remove();
            
            try {
              const rawData: RawSensorData = {
                accelerometer: accelData,
                gyroscope: { x: 0, y: 0, z: 0 },
              };

              const cal = createCalibration(rawData);
              
              if (!cal) {
                throw new Error('Failed to create calibration');
              }
              
              setCalibration(cal);
              setIsCalibrated(true);
              resolve();
            } catch (error: any) {
              console.error('Calibration processing failed:', error);
              setIsCalibrated(false);
              reject(error instanceof Error ? error : new Error('Calibration failed'));
            }
          }
        });
        
        // Timeout after 2 seconds if no data received
        setTimeout(() => {
          if (!resolved) {
            tempListener.remove();
            // Use default calibration if sensor doesn't respond
            const defaultCal = createCalibration({
              accelerometer: { x: 0, y: 0, z: -9.81 }, // Standard gravity
              gyroscope: { x: 0, y: 0, z: 0 },
            });
            setCalibration(defaultCal);
            setIsCalibrated(true);
            resolve();
          }
        }, 2000);
      });
    } catch (error: any) {
      console.error('Calibration failed:', error);
      setIsCalibrated(false);
      throw error instanceof Error ? error : new Error('Calibration failed');
    }
  }, []);

  // Start recording
  const startRecording = useCallback(() => {
    if (!isCalibrated) return;

    setIsRecording(true);
    setRunState(RunState.ARMED);
    setSamples([]);
    setSoloComboState(initSoloScoring());
    if (detectionStateRef.current !== null) {
      detectionStateRef.current = initDriftDetection();
    }
    lastSampleTimeRef.current = Date.now() / 1000;
    previousSampleRef.current = null;
    setCurrentScore(0);
    setComboMultiplier(1.0);
  }, [isCalibrated]);

  // Stop recording
  const stopRecording = useCallback(() => {
    setIsRecording(false);
    setRunState(RunState.IDLE);
  }, []);

  // Process sensor update
  const processSensorUpdate = useCallback(
    (rawData: RawSensorData, timestamp: number) => {
      const currentTime = timestamp / 1000;
      const dt = lastSampleTimeRef.current > 0 
        ? currentTime - lastSampleTimeRef.current 
        : 0.01; // Default 100Hz

      // Process telemetry sample
      const sample = processTelemetrySample(
        rawData,
        calibration,
        previousSampleRef.current,
        currentTime
      );

      // Update zone status for auto-start mode
      if (recordingMode === 'auto' && trackConfig && sample.latitude && sample.longitude) {
        const point = { lat: sample.latitude, lon: sample.longitude };
        const inStartZone = isInZone(point, trackConfig.startZone);
        const inFinishZone = isInZone(point, trackConfig.endZone);
        
        if (runState === RunState.RUNNING && inFinishZone) {
          setZoneStatus('in_finish');
        } else if (runState === RunState.ARMED && inStartZone) {
          setZoneStatus('in_start');
        } else if (runState === RunState.ARMED && !inStartZone) {
          // Check distance to start zone for "approaching" status
          if (trackConfig.startZone.type === 'circle' && trackConfig.startZone.center && trackConfig.startZone.radius) {
            const R = 6371000; // Earth radius in meters
            const dLat = (point.lat - trackConfig.startZone.center.lat) * Math.PI / 180;
            const dLon = (point.lon - trackConfig.startZone.center.lon) * Math.PI / 180;
            const a = 
              Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(trackConfig.startZone.center.lat * Math.PI / 180) * Math.cos(point.lat * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            const distance = R * c;
            const approachRadius = trackConfig.startZone.radius * 2; // Within 2x radius = approaching
            if (distance <= approachRadius) {
              setZoneStatus('approaching_start');
            } else {
              setZoneStatus('none');
            }
          } else {
            setZoneStatus('none');
          }
        } else if (runState === RunState.IDLE || runState === RunState.SUMMARY) {
          setZoneStatus('none');
        }
      } else {
        setZoneStatus('none');
      }

      // Only update current telemetry when recording (ARMED or RUNNING state)
      // This ensures no data is displayed until recording starts
      if (runState === RunState.ARMED || runState === RunState.RUNNING) {
        setCurrentTelemetry(sample);
      }

      // Update drift detection
      const driftActive = updateDriftActive(
        sample,
        detectionStateRef.current,
        dt
      );

      // Handle run state transitions
      if (runState === RunState.ARMED) {
        if (shouldStartRun(sample, detectionStateRef.current, trackConfig)) {
          setRunState(RunState.RUNNING);
          detectionStateRef.current.runStartTime = currentTime;
        }
      }

      if (runState === RunState.RUNNING) {
        // Add sample to collection
        setSamples((prev) => [...prev, sample]);

        // Check for transitions
        const isTransition = detectTransition(sample, detectionStateRef.current);

        // Update solo scoring
        if (mode === 'solo') {
          // Calculate updated state first
          const updatedState = updateSoloScoring(
            sample,
            soloComboState,
            driftActive,
            dt,
            isTransition
          );
          // Update all states separately to avoid nested updates causing infinite loops
          setSoloComboState(updatedState);
          setCurrentScore(updatedState.totalScore);
          setComboMultiplier(updatedState.comboMultiplier);
        }

        // Check for run end
        if (shouldEndRun(sample, detectionStateRef.current, dt, trackConfig)) {
          setRunState(RunState.SUMMARY);
          stopRecording();
        }
      }

      previousSampleRef.current = sample;
      lastSampleTimeRef.current = currentTime;
    },
    [calibration, runState, mode, stopRecording, trackConfig, soloComboState, recordingMode]
  );

  // Setup sensor listeners
  useEffect(() => {
    if (!isRecording || Platform.OS === 'web') {
      return;
    }

    // Reset gyro data ref
    gyroDataRef.current = { x: 0, y: 0, z: 0 };
    
    const accelSub = Accelerometer.addListener((data) => {
      const timestamp = Date.now();
      
      // Merge with latest gyro and location data
      processSensorUpdate(
        {
          accelerometer: data,
          gyroscope: gyroDataRef.current,
          location: locationDataRef.current ? {
            latitude: locationDataRef.current.coords.latitude,
            longitude: locationDataRef.current.coords.longitude,
            altitude: locationDataRef.current.coords.altitude || 0,
            speed: locationDataRef.current.coords.speed || 0, // m/s from GPS
            heading: locationDataRef.current.coords.heading || 0, // degrees
          } : undefined,
        },
        timestamp
      );
    });

    const gyroSub = Gyroscope.addListener((data) => {
      // Store gyro data for merging with accel data
      gyroDataRef.current = data;
    });

    // Location updates (only if permission granted)
    let locationSub: Location.LocationSubscription | null = null;
    
    const setupLocation = async () => {
      try {
        if (Platform.OS === 'web') {
          return; // No location on web
        }
        
        // Check permissions before watching
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Location permission not granted, skipping location tracking');
          subscriptionsRef.current = [accelSub, gyroSub];
          return;
        }
        
        locationSub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 1,
            timeInterval: 100, // 10Hz for location
          },
          (location) => {
            // Store latest location data for merging with sensor data
            const now = Date.now();
            const timeSinceLastUpdate = now - lastGpsUpdateRef.current;
            
            // Check if GPS signal was lost and now resumed
            if (timeSinceLastUpdate > 2000 && locationDataRef.current !== null) {
              // GPS was lost for more than 2 seconds, now resumed
              console.log('GPS signal resumed');
              setGpsStatus('resumed');
              setTimeout(() => setGpsStatus('active'), 1000);
            } else {
              setGpsStatus('active');
            }
            
            locationDataRef.current = location;
            lastGpsUpdateRef.current = now;
          }
        );
        
        // Monitor GPS signal loss
        const gpsMonitorInterval = setInterval(() => {
          const timeSinceLastUpdate = Date.now() - lastGpsUpdateRef.current;
          if (timeSinceLastUpdate > 3000 && locationDataRef.current !== null) {
            // No GPS update for 3+ seconds - signal lost
            console.warn('GPS signal lost');
            setGpsStatus('lost');
          }
        }, 1000);
        
        // Store interval for cleanup
        (subscriptionsRef.current as any).gpsMonitorInterval = gpsMonitorInterval;
        
        if (locationSub) {
          subscriptionsRef.current = [accelSub, gyroSub, locationSub];
        } else {
          subscriptionsRef.current = [accelSub, gyroSub];
        }
      } catch (error) {
        console.error('Failed to setup location tracking:', error);
        subscriptionsRef.current = [accelSub, gyroSub];
      }
    };
    
    setupLocation();

    return () => {
      subscriptionsRef.current.forEach((sub) => {
        try {
          if (sub && typeof sub.remove === 'function') {
            sub.remove();
          }
        } catch (error) {
          console.error('Error removing subscription:', error);
        }
      });
      
      // Clear GPS monitor interval if it exists
      if ((subscriptionsRef.current as any).gpsMonitorInterval) {
        clearInterval((subscriptionsRef.current as any).gpsMonitorInterval);
      }
      
      subscriptionsRef.current = [];
      Accelerometer.removeAllListeners();
      Gyroscope.removeAllListeners();
      Magnetometer.removeAllListeners();
    };
  }, [isRecording, processSensorUpdate]);

  // Calculate final run result
  const getRunResult = useCallback((): RunResult | null => {
    if (samples.length === 0) return null;

    const startTime = samples[0].t;
    const endTime = samples[samples.length - 1].t;
    const duration = endTime - startTime;

    // Find best location: prefer first sample with GPS, fallback to last sample with GPS
    let location: { latitude: number; longitude: number } | undefined = undefined;
    const firstSampleWithGps = samples.find(s => s.latitude && s.longitude);
    const lastSampleWithGps = [...samples].reverse().find(s => s.latitude && s.longitude);
    
    if (firstSampleWithGps) {
      location = {
        latitude: firstSampleWithGps.latitude!,
        longitude: firstSampleWithGps.longitude!,
      };
    } else if (lastSampleWithGps) {
      location = {
        latitude: lastSampleWithGps.latitude!,
        longitude: lastSampleWithGps.longitude!,
      };
    }
    
    // Count samples with GPS data
    const samplesWithGps = samples.filter(s => s.latitude && s.longitude).length;
    const totalSamples = samples.length;
    
    console.log('Run result calculated', {
      totalSamples,
      samplesWithGps,
      gpsCoverage: totalSamples > 0 ? `${Math.round((samplesWithGps / totalSamples) * 100)}%` : '0%',
      hasLocation: !!location,
      gpsStatus,
    });

    const result: RunResult = {
      id: Date.now().toString(),
      mode,
      samples, // All samples included, even those without GPS
      startTime,
      endTime,
      duration,
      location,
    };

    if (mode === 'solo') {
      result.soloScore = calculateSoloScoreResult(soloComboState, samples);
    } else if ((mode === 'battle' || mode === 'tandem' || mode === 'online') && trackConfig) {
      // Use layout's trackConfig for online scoring
      result.onlineScore = scoreOnlineRun(samples, trackConfig);
    }

    return result;
  }, [samples, mode, soloComboState, trackConfig]);

  return {
    isCalibrated,
    isRecording,
    runState,
    currentTelemetry,
    currentScore,
    comboMultiplier,
    samples,
    zoneStatus, // Zone status for auto-start mode
    gpsStatus, // GPS signal status
    handleCalibrate,
    startRecording,
    stopRecording,
    getRunResult,
  };
}

