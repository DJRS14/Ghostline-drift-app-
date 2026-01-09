import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  Alert,
  Modal,
  Share,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
// Conditional import for expo-camera (may not be installed)
let CameraView: any;
let CameraType: any;
let useCameraPermissions: any;
let useMicrophonePermissions: any;

try {
  const cameraModule = require('expo-camera');
  CameraView = cameraModule.CameraView;
  CameraType = cameraModule.CameraType;
  useCameraPermissions = cameraModule.useCameraPermissions;
  useMicrophonePermissions = cameraModule.useMicrophonePermissions;
} catch (e) {
  // expo-camera not installed - will show fallback UI
  console.warn('expo-camera not installed. Camera features will be limited.');
}

// Conditional import for expo-av (for video playback)
let Video: any;
let useVideoPlayer: any;

try {
  const avModule = require('expo-av');
  Video = avModule.Video;
  useVideoPlayer = avModule.useVideoPlayer;
} catch (e) {
  // expo-av not installed - video playback will be limited
  console.warn('expo-av not installed. Video playback features will be limited.');
}
import { 
  Video as VideoIcon, 
  Play,
  Square,
  Gauge,
  X,
  Share2,
  MapPin,
  Pause,
  CheckSquare,
  ChevronDown,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTelemetryRecording } from '@/hooks/useTelemetryRecording';
import { msToMph, radToDeg } from '@/utils/telemetry';
import { saveRun } from '@/services/runStorage';
import { MapView, Marker, Polyline, PROVIDER_GOOGLE, isMapAvailable } from '@/utils/maps';
// Import expo-file-system for saving videos permanently
import * as FileSystem from 'expo-file-system';

const { width, height } = Dimensions.get('window');

// Format time in seconds to MM:SS
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function CameraScreen() {
  const { theme, user } = useAuth();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  
  // Handle camera permissions (with fallback if expo-camera not available)
  // Must call hook unconditionally - create a wrapper hook
  const cameraPermissionsResult = useCameraPermissions 
    ? useCameraPermissions() 
    : null;
  const microphonePermissionsResult = useMicrophonePermissions 
    ? useMicrophonePermissions() 
    : null;
  
  const permission = cameraPermissionsResult?.[0] || { granted: false };
  const requestPermission = cameraPermissionsResult?.[1] || (async () => ({ granted: false }));
  const microphonePermission = microphonePermissionsResult?.[0] || { granted: false };
  const requestMicrophonePermission = microphonePermissionsResult?.[1] || (async () => ({ granted: false }));
  const cameraRef = useRef<any>(null);
  const recordingPromiseRef = useRef<Promise<any> | null>(null);

  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [showPostRecordingMenu, setShowPostRecordingMenu] = useState(false);
  const [showReplay, setShowReplay] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [gpsPoints, setGpsPoints] = useState<Array<{ latitude: number; longitude: number; timestamp: number }>>([]);
  const [showOverlayOptions, setShowOverlayOptions] = useState(false);
  // Auto-enable stamp for free users
  const defaultStampEnabled = !user?.hasActiveSubscription;
  
  const [overlayOptions, setOverlayOptions] = useState({
    gpsMap: false,
    speed: false,
    angle: false,
    duration: false,
    gForce: false,
    ghostlineStamp: defaultStampEnabled, // Auto-enable for free users
  });
  
  // Update stamp when user subscription changes
  useEffect(() => {
    const shouldHaveStamp = !user?.hasActiveSubscription;
    if (overlayOptions.ghostlineStamp !== shouldHaveStamp) {
      setOverlayOptions(prev => ({
        ...prev,
        ghostlineStamp: shouldHaveStamp,
      }));
    }
  }, [user?.hasActiveSubscription]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoPosition, setVideoPosition] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const videoPlayerRef = useRef<any>(null);
  const gpsMapRef = useRef<any>(null);

  const {
    isCalibrated,
    isRecording: isTelemetryRecording,
    currentTelemetry,
    handleCalibrate,
    startRecording: startTelemetryRecording,
    stopRecording: stopTelemetryRecording,
    getRunResult,
    samples,
  } = useTelemetryRecording('solo', 'manual');

  // Check if camera is available
  const isCameraAvailable = CameraView && Platform.OS !== 'web';

  // Collect GPS points during recording
  useEffect(() => {
    if (isRecording && currentTelemetry && currentTelemetry.latitude && currentTelemetry.longitude) {
      setGpsPoints(prev => [...prev, {
        latitude: currentTelemetry.latitude!,
        longitude: currentTelemetry.longitude!,
        timestamp: currentTelemetry.t,
      }]);
    }
  }, [isRecording, currentTelemetry]);

  // Calculate map region to fit all GPS points
  const calculateGpsMapRegion = () => {
    if (gpsPoints.length === 0) return null;
    
    const lats = gpsPoints.map(p => p.latitude);
    const lngs = gpsPoints.map(p => p.longitude);
    
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    
    const latDelta = Math.max((maxLat - minLat) * 1.5, 0.01);
    const lngDelta = Math.max((maxLng - minLng) * 1.5, 0.01);
    
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  };

  // Fit map to GPS coordinates when points change
  useEffect(() => {
    if (gpsMapRef.current && gpsPoints.length > 0 && isMapAvailable() && overlayOptions.gpsMap) {
      const coordinates = gpsPoints.map(p => ({ latitude: p.latitude, longitude: p.longitude }));
      
      if (coordinates.length > 0 && gpsMapRef.current.fitToCoordinates) {
        setTimeout(() => {
          try {
            gpsMapRef.current.fitToCoordinates(coordinates, {
              edgePadding: { top: 20, right: 20, bottom: 20, left: 20 },
              animated: true,
            });
          } catch (error) {
            console.warn('Failed to fit GPS map to coordinates:', error);
          }
        }, 100);
      }
    }
  }, [gpsPoints.length, overlayOptions.gpsMap]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      Alert.alert('Camera Not Available', 'Camera features are not available in the web version.');
    }
  }, []);
  
  // Reset camera ready state when facing changes
  useEffect(() => {
    if (isCameraAvailable) {
      setIsCameraReady(false);
    }
  }, [facing, isCameraAvailable]);

  const handleCalibratePress = async () => {
    try {
      await handleCalibrate();
    } catch (error: any) {
      Alert.alert('Calibration Failed', error?.message || 'Please try again.');
    }
  };

  const handleToggleRecording = async () => {
    // If stopping, allow it regardless of other conditions
    if (isRecording) {
      // This will be handled in the else block below
    } else {
      // Starting recording - check prerequisites
      if (!isCalibrated) {
        Alert.alert('Calibration Required', 'Please calibrate your device first.');
        return;
      }

      if (!permission?.granted) {
        const result = await requestPermission();
        if (!result.granted) {
          Alert.alert('Camera Permission Required', 'Please grant camera permission to record videos.');
          return;
        }
      }
      
      // Request microphone permission for audio recording (required for video with audio)
      if (!microphonePermission?.granted && Platform.OS !== 'web') {
        const micResult = await requestMicrophonePermission();
        if (!micResult.granted) {
          // Continue without audio - video will be recorded without sound
          console.warn('Microphone permission not granted - video will be recorded without audio');
        }
      }
    }

    if (!isRecording) {
      // Start recording
      if (!isCameraReady && isCameraAvailable) {
        Alert.alert('Camera Not Ready', 'Please wait for the camera to initialize.');
        return;
      }
      
      try {
        setIsRecording(true);
        setGpsPoints([]); // Reset GPS points for new recording
        
        // Start telemetry recording and verify it's actually recording
        startTelemetryRecording();
        console.log('✅ Telemetry recording started');
        
        // Verify telemetry is recording after a short delay
        setTimeout(() => {
          if (samples.length === 0) {
            console.warn('⚠️ No telemetry samples collected after starting recording');
            console.warn('   This may indicate sensors are not working or permissions are missing');
          } else {
            console.log(`✅ Telemetry recording active - ${samples.length} samples collected`);
          }
        }, 1000);
        
        // Start camera recording if available and ready
        if (isCameraAvailable && cameraRef.current && isCameraReady) {
          // Use a more conservative approach with much longer delays
          const startCameraRecording = async (retryCount = 0) => {
            try {
              // Wait significantly longer - expo-camera needs substantial time after onCameraReady
              // Even if isCameraReady is true, the internal state may not be ready
              // Wait 5 seconds initially, then check multiple times
              await new Promise(resolve => setTimeout(resolve, 5000));
              
              if (!cameraRef.current) {
                console.warn('⚠️ Camera ref is null, cannot start recording');
                return;
              }
              
              // Check multiple times with delays to ensure camera is truly ready
              let isActuallyReady = false;
              for (let i = 0; i < 5; i++) {
                if (cameraRef.current && typeof cameraRef.current.recordAsync === 'function') {
                  // Wait additional time between checks
                  await new Promise(resolve => setTimeout(resolve, 1000));
                  
                  // On last attempt, mark as ready
                  if (i === 4) {
                    isActuallyReady = true;
                    break;
                  }
                } else {
                  // Method not available, wait and retry
                  await new Promise(resolve => setTimeout(resolve, 1000));
                }
              }
              
              if (!isActuallyReady || !cameraRef.current || typeof cameraRef.current.recordAsync !== 'function') {
                if (retryCount < 2) { // Reduced retries since we're waiting longer
                  console.log(`🔄 Retrying camera recording (attempt ${retryCount + 2})...`);
                  setTimeout(() => startCameraRecording(retryCount + 1), 5000);
                  return;
                }
                console.warn('⚠️ Camera not ready after extended wait');
                return;
              }
              
              // Start recording - recordAsync returns a promise that resolves when recording stops
              // Export quality restrictions: Free users get 720p, subscribers get 1080p
              console.log('🎥 Attempting to start camera recording...');
              
              // Check microphone permission before starting recording
              const hasMicPermission = microphonePermission?.granted || false;
              if (!hasMicPermission && Platform.OS === 'android') {
                console.warn('⚠️ Microphone permission not granted - video will be recorded without audio');
              }
              
              // Configure recording options
              const recordingOptions: any = {
                quality: user?.hasActiveSubscription ? '1080p' : '720p',
                maxDuration: 300, // 5 minutes max
              };
              
              // Only set mute if we explicitly don't have permission
              // expo-camera will handle audio automatically if permission is granted
              if (!hasMicPermission) {
                recordingOptions.mute = true;
                console.warn('⚠️ Recording without audio due to missing microphone permission');
              }
              
              const recordingPromise = cameraRef.current.recordAsync(recordingOptions);
              
              // Store the promise so we can stop recording later
              recordingPromiseRef.current = recordingPromise;
              console.log('✅ Camera recording promise created');
              
              recordingPromise.then((video: any) => {
                console.log('✅ Video recording promise resolved:', video?.uri);
                if (video && video.uri) {
                  // Don't set recordingUri here - wait for stop handler to copy to permanent storage
                  console.log('📹 Video URI received (will be copied to permanent storage on stop)');
                } else {
                  console.warn('⚠️ Video promise resolved but no URI in video object:', video);
                }
              }).catch((cameraError: any) => {
                console.warn('❌ Camera recording promise rejected:', cameraError);
                recordingPromiseRef.current = null;
                // Don't retry here - the error is likely permanent
                // Continue with telemetry only
                console.warn('⚠️ Camera recording failed, continuing with telemetry only');
              });
            } catch (cameraError: any) {
              console.warn('❌ Camera recording error:', cameraError);
              recordingPromiseRef.current = null;
              console.warn('⚠️ Camera recording not available, continuing with telemetry only');
            }
          };
          
          // Start the camera recording process
          startCameraRecording();
        }
        // If camera not available, continue with telemetry only
      } catch (error: any) {
        console.error('Failed to start recording:', error);
        Alert.alert('Recording Error', error?.message || 'Failed to start recording.');
        setIsRecording(false);
      }
    } else {
      // Stop recording
      console.log('🛑 Stop button pressed, isRecording:', isRecording);
      
      // Prevent multiple stop attempts
      if (!isRecording || isStopping) {
        console.warn('⚠️ Stop pressed but not recording or already stopping');
        return;
      }
      
      setIsStopping(true);
      
      try {
        // Stop telemetry recording first (this is critical)
        stopTelemetryRecording();
        console.log('✅ Telemetry recording stopped');
        
        // Stop camera recording if available
        if (isCameraAvailable && cameraRef.current) {
          try {
            // Check if recording is actually active
            if (recordingPromiseRef.current) {
              console.log('🛑 Stopping camera recording...');
              
              // In expo-camera v17, stopRecording() stops the recording
              // The promise from recordAsync() will resolve with the video object
              if (cameraRef.current.stopRecording && typeof cameraRef.current.stopRecording === 'function') {
                try {
                  // Call stopRecording - this will cause the recordAsync promise to resolve
                  const stopResult = cameraRef.current.stopRecording();
                  console.log('🛑 Camera stopRecording() called');
                  
                  // If stopRecording returns a promise, wait for it
                  if (stopResult && typeof stopResult.then === 'function') {
                    await stopResult;
                    console.log('✅ Stop recording promise resolved');
                  }
                } catch (stopError: any) {
                  console.error('❌ Error calling stopRecording:', stopError);
                }
              } else {
                console.warn('⚠️ stopRecording method not found on camera ref');
                // Try alternative: the promise should resolve when recording naturally stops
              }
            } else {
              console.warn('⚠️ No recording promise found - camera may not have been recording');
            }
          } catch (cameraError: any) {
            console.error('❌ Camera stop error:', cameraError);
            // Continue anyway - telemetry is already stopped
          }
        }
        
        // Update recording state after stopping operations
        setIsRecording(false);
        
        // Small delay to allow stopRecording to trigger promise resolution
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Wait for video URI to be set (if camera recording was active)
        let finalVideoUri = recordingUri; // Start with existing URI
        const currentPromise = recordingPromiseRef.current;
        
        if (currentPromise) {
          console.log('⏳ Waiting for video recording promise to resolve...');
          
          try {
            // Wait for the promise to resolve (it resolves when stopRecording is called)
            const video = await Promise.race([
              currentPromise,
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Video recording timeout')), 10000)
              )
            ]);
            
            console.log('📹 Video promise resolved:', video);
            
            if (video && video.uri) {
              // Copy video to permanent storage
              try {
                const videoFileName = `video_${Date.now()}.mp4`;
                const documentDir = FileSystem.documentDirectory;
                
                if (!documentDir) {
                  throw new Error('FileSystem documentDirectory not available');
                }
                
                const permanentVideoUri = `${documentDir}${videoFileName}`;
                
                console.log('💾 Copying video to permanent storage...');
                console.log('   From:', video.uri);
                console.log('   To:', permanentVideoUri);
                
                // Ensure the directory exists
                const dirInfo = await FileSystem.getInfoAsync(documentDir);
                if (!dirInfo.exists) {
                  await FileSystem.makeDirectoryAsync(documentDir, { intermediates: true });
                }
                
                // Copy the video file to document directory
                await FileSystem.copyAsync({
                  from: video.uri,
                  to: permanentVideoUri,
                });
                
                // Verify the file was copied successfully
                const copiedFileInfo = await FileSystem.getInfoAsync(permanentVideoUri);
                if (!copiedFileInfo.exists) {
                  throw new Error('Video file was not copied successfully - file does not exist after copy');
                }
                
                console.log('✅ Video copied to permanent storage:', permanentVideoUri);
                console.log('   File size:', copiedFileInfo.size, 'bytes');
                console.log('   File exists:', copiedFileInfo.exists);
                finalVideoUri = permanentVideoUri;
                setRecordingUri(permanentVideoUri);
              } catch (copyError: any) {
                console.error('❌ Failed to copy video to permanent storage:', copyError);
                console.error('   Error details:', copyError.message);
                // Try to use original URI as fallback, but warn user
                finalVideoUri = video.uri;
                setRecordingUri(video.uri);
                Alert.alert(
                  'Video Storage Warning',
                  'Video was recorded but may not persist after app restart. The video file could not be copied to permanent storage.',
                  [{ text: 'OK' }]
                );
                console.warn('⚠️ Using temporary video URI (may not persist):', video.uri);
              }
              
              // Clear the promise ref after successful resolution
              recordingPromiseRef.current = null;
            } else {
              console.warn('⚠️ Video promise resolved but no URI:', video);
              // Check if recordingUri was set by the promise handler
              if (recordingUri) {
                // If we have a URI but it's not in documentDirectory, try to copy it
                if (recordingUri && !recordingUri.startsWith(FileSystem.documentDirectory)) {
                  try {
                    const videoFileName = `video_${Date.now()}.mp4`;
                    const documentDir = FileSystem.documentDirectory;
                    const permanentVideoUri = `${documentDir}${videoFileName}`;
                    
                    await FileSystem.copyAsync({
                      from: recordingUri,
                      to: permanentVideoUri,
                    });
                    
                    // Verify copy
                    const fileInfo = await FileSystem.getInfoAsync(permanentVideoUri);
                    if (fileInfo.exists) {
                      finalVideoUri = permanentVideoUri;
                      setRecordingUri(permanentVideoUri);
                      console.log('✅ Copied existing recordingUri to permanent storage');
                    } else {
                      throw new Error('File does not exist after copy');
                    }
                  } catch (copyError: any) {
                    console.error('Failed to copy existing URI:', copyError);
                    finalVideoUri = recordingUri;
                    console.log('✅ Using existing recordingUri from state:', recordingUri);
                  }
                } else {
                  finalVideoUri = recordingUri;
                  console.log('✅ Using existing recordingUri from state (already in documentDirectory):', recordingUri);
                }
              }
              // Clear the promise ref
              recordingPromiseRef.current = null;
            }
          } catch (error: any) {
            console.warn('⚠️ Video recording promise not resolved:', error?.message || error);
            // Check if recordingUri was set by the promise handler (might have resolved already)
            if (recordingUri) {
              // If we have a URI but it's not in documentDirectory, try to copy it
              if (recordingUri && !recordingUri.startsWith(FileSystem.documentDirectory)) {
                try {
                  const videoFileName = `video_${Date.now()}.mp4`;
                  const documentDir = FileSystem.documentDirectory;
                  const permanentVideoUri = `${documentDir}${videoFileName}`;
                  
                  await FileSystem.copyAsync({
                    from: recordingUri,
                    to: permanentVideoUri,
                  });
                  
                  // Verify copy
                  const fileInfo = await FileSystem.getInfoAsync(permanentVideoUri);
                  if (fileInfo.exists) {
                    finalVideoUri = permanentVideoUri;
                    setRecordingUri(permanentVideoUri);
                    console.log('✅ Copied existing recordingUri to permanent storage (promise resolved early)');
                  } else {
                    throw new Error('File does not exist after copy');
                  }
                } catch (copyError: any) {
                  console.error('Failed to copy existing URI (early):', copyError);
                  finalVideoUri = recordingUri;
                  console.log('✅ Using existing recordingUri (promise resolved early):', recordingUri);
                }
              } else {
                finalVideoUri = recordingUri;
                console.log('✅ Using existing recordingUri (promise resolved early, already permanent):', recordingUri);
              }
            }
            // Clear the promise ref to prevent future issues
            recordingPromiseRef.current = null;
          }
        } else {
          console.log('ℹ️ No recording promise to wait for');
          // Still check if we have a recordingUri from a previous resolution
          if (recordingUri) {
            // If we have a URI but it's not in documentDirectory, try to copy it
            if (recordingUri && !recordingUri.startsWith(FileSystem.documentDirectory)) {
              try {
                const videoFileName = `video_${Date.now()}.mp4`;
                const documentDir = FileSystem.documentDirectory;
                const permanentVideoUri = `${documentDir}${videoFileName}`;
                
                await FileSystem.copyAsync({
                  from: recordingUri,
                  to: permanentVideoUri,
                });
                
                // Verify copy
                const fileInfo = await FileSystem.getInfoAsync(permanentVideoUri);
                if (fileInfo.exists) {
                  finalVideoUri = permanentVideoUri;
                  setRecordingUri(permanentVideoUri);
                  console.log('✅ Copied existing recordingUri to permanent storage (no promise, but URI exists)');
                } else {
                  throw new Error('File does not exist after copy');
                }
              } catch (copyError: any) {
                console.error('Failed to copy existing URI (no promise):', copyError);
                finalVideoUri = recordingUri;
                console.log('✅ Using existing recordingUri (no promise, but URI exists):', recordingUri);
              }
            } else {
              finalVideoUri = recordingUri;
              console.log('✅ Using existing recordingUri (no promise, already permanent):', recordingUri);
            }
          } else {
            console.warn('⚠️ No recording promise and no existing recordingUri');
          }
        }
        
        // Final check: if we still don't have a video URI, log it for debugging
        if (!finalVideoUri) {
          console.warn('⚠️ No video URI captured after all attempts');
        } else {
          console.log('✅ Final video URI to save:', finalVideoUri);
        }
        
        // Small delay to ensure telemetry has finished processing
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Get run result and save it with video URI
        const result = getRunResult();
        console.log('📊 Run result:', result ? `ID: ${result.id}, Samples: ${result.samples.length}, Duration: ${result.duration.toFixed(2)}s` : 'null');
        console.log('🎥 Video URI before save:', finalVideoUri || 'none');
        console.log('📈 Current samples count:', samples.length);
        
        if (!result) {
          if (samples.length === 0) {
            Alert.alert(
              'No Data Recorded',
              'No telemetry data was collected during this recording. Please check:\n\n' +
              '• Sensor permissions are granted\n' +
              '• Device is calibrated\n' +
              '• Recording was active for at least a few seconds\n\n' +
              'The recording cannot be saved without telemetry data.',
              [{ text: 'OK' }]
            );
          } else {
            Alert.alert('Error', 'Failed to process recording data. Please try again.');
          }
          setIsStopping(false);
          return;
        }
        
        if (result.samples.length > 0) {
          try {
            // Add video URI to run result if available (undefined if camera failed)
            if (finalVideoUri) {
              result.videoUri = finalVideoUri;
              console.log('✅ Added videoUri to result:', finalVideoUri);
            } else {
              // Camera failed or no video - run will be saved without videoUri
              console.log('ℹ️ Saving run without video (camera unavailable or failed)');
              // Explicitly set to undefined to ensure it's not saved
              result.videoUri = undefined;
            }
            
            console.log('💾 Saving run with videoUri:', result.videoUri || 'none (telemetry only)');
            await saveRun(result);
            console.log('✅ Run saved successfully! ID:', result.id, 'Video URI:', result.videoUri || 'none (telemetry only)');
            
            // Show message if no video
            if (!finalVideoUri) {
              Alert.alert(
                'Run Saved (Telemetry Only)',
                'Your run has been saved with telemetry data. Video recording was not available.',
                [{ text: 'OK' }]
              );
            }
          } catch (error: any) {
            console.error('❌ Failed to save run:', error);
            console.error('Error details:', error?.message, error?.stack);
            Alert.alert('Save Error', 'Failed to save run. Please try again.');
          }
        } else {
          console.warn('⚠️ No run data to save - samples:', samples.length);
          Alert.alert(
            'No Data',
            'No telemetry samples were collected. The recording cannot be saved.',
            [{ text: 'OK' }]
          );
        }
        
        // Automatically show replay screen if we have a video, otherwise show menu
        if (finalVideoUri || recordingUri) {
          console.log('🎬 Auto-opening replay screen...');
          setShowReplay(true);
          setShowPostRecordingMenu(false);
        } else {
          // No video, show menu with options
          setShowPostRecordingMenu(true);
        }
      } catch (error: any) {
        console.error('❌ Failed to stop recording:', error);
        Alert.alert('Recording Error', error?.message || 'Failed to stop recording.');
        setIsRecording(false);
      } finally {
        setIsStopping(false);
      }
    }
  };

  const toggleCameraFacing = () => {
    if (isRecording) {
      Alert.alert('Cannot Switch Camera', 'Please stop recording before switching cameras.');
      return;
    }
    setIsCameraReady(false); // Reset ready state when switching cameras
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  if (!isCameraAvailable) {
    // Show fallback UI if camera is not available
    return (
      <View style={[styles.container, { backgroundColor: colors.background, flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
        <Text style={[styles.placeholderText, { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 12 }]}>
          Camera Not Available
        </Text>
        <Text style={[styles.placeholderText, { color: colors.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: 24 }]}>
          To enable camera features, install expo-camera:{'\n\n'}
          npm install expo-camera --legacy-peer-deps
        </Text>
        <Text style={[styles.placeholderText, { color: colors.textSecondary, fontSize: 12, textAlign: 'center' }]}>
          Telemetry recording will still work without camera
        </Text>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.text }]}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
        <Text style={[styles.permissionText, { color: colors.text }]}>
          Camera permission is required to record videos.
        </Text>
        <TouchableOpacity
          style={[styles.permissionButton, { backgroundColor: colors.primary }]}
          onPress={requestPermission}
        >
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        onCameraReady={() => {
          console.log('✅ Camera onCameraReady callback fired');
          
          // Wait much longer before marking as ready
          // expo-camera needs significant time after onCameraReady for internal state to be ready
          setTimeout(() => {
            if (cameraRef.current && typeof cameraRef.current.recordAsync === 'function') {
              // Wait even more time to ensure internal state is fully ready
              setTimeout(() => {
                if (cameraRef.current && typeof cameraRef.current.recordAsync === 'function') {
                  setIsCameraReady(true);
                  console.log('✅ Camera marked ready after extended delay (6 seconds total)');
                } else {
                  console.warn('⚠️ Camera ref lost during final delay');
                }
              }, 3000); // Additional 3 second delay
            } else {
              console.warn('⚠️ Camera ref or recordAsync method not available after initial delay');
            }
          }, 3000); // Initial 3 second delay after onCameraReady
        }}
        onMountError={(error: any) => {
          console.error('❌ Camera mount error:', error);
          Alert.alert('Camera Error', 'Failed to initialize camera. Please try again.');
        }}
      />
      
      {/* Camera Loading Indicator - Shows when camera is initializing */}
      {isCameraAvailable && !isCameraReady && (
        <View style={[styles.cameraLoadingOverlay, { paddingTop: insets.top }]}>
          <View style={[styles.cameraLoadingContainer, { backgroundColor: 'rgba(0,0,0,0.8)' }]}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.cameraLoadingText}>Initializing Camera...</Text>
            <Text style={styles.cameraLoadingSubtext}>Please wait</Text>
          </View>
        </View>
      )}

      {/* Telemetry Overlay - Positioned absolutely over camera */}
      <View style={styles.overlay}>
        {/* GPS Data in Top Left Corner - Only shown during recording */}
        {isRecording && currentTelemetry && (
          <View style={[styles.gpsOverlay, { paddingTop: insets.top + 16 }]}>
            <View style={[styles.gpsDataBox, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
              <View style={styles.gpsRow}>
                <MapPin size={12} color="#FFFFFF" />
                <Text style={styles.gpsLabel}>GPS</Text>
              </View>
              <Text style={styles.gpsValue}>
                {currentTelemetry.latitude !== undefined && currentTelemetry.longitude !== undefined
                  ? `${currentTelemetry.latitude.toFixed(6)}, ${currentTelemetry.longitude.toFixed(6)}`
                  : 'No GPS'}
              </Text>
              <View style={styles.gpsMetricsRow}>
                <View style={styles.gpsMetric}>
                  <Text style={styles.gpsMetricLabel}>SPEED</Text>
                  <Text style={styles.gpsMetricValue}>
                    {msToMph(currentTelemetry.speed).toFixed(0)} MPH
                  </Text>
                </View>
                <View style={styles.gpsMetric}>
                  <Text style={styles.gpsMetricLabel}>ANGLE</Text>
                  <Text style={styles.gpsMetricValue}>
                    {radToDeg(Math.abs(currentTelemetry.driftAngle)).toFixed(0)}°
                  </Text>
                </View>
                <View style={styles.gpsMetric}>
                  <Text style={styles.gpsMetricLabel}>G-FORCE</Text>
                  <Text style={styles.gpsMetricValue}>
                    {Math.abs(currentTelemetry.latG / 9.81).toFixed(1)}G
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Bottom controls */}
        <View style={[styles.bottomControls, { paddingBottom: insets.bottom }]}>
          {!isCalibrated && (
            <TouchableOpacity
              style={[styles.calibrateButton, { backgroundColor: colors.primary }]}
              onPress={handleCalibratePress}
            >
              <Gauge size={20} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.calibrateButtonText}>Calibrate</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            style={[
              styles.recordButton,
              { 
                backgroundColor: isRecording ? colors.error : colors.primary,
                opacity: (isRecording || isStopping)
                  ? 1 
                  : (isCalibrated && (isCameraReady || !isCameraAvailable)) ? 1 : 0.5,
              },
            ]}
            onPress={handleToggleRecording}
            disabled={(isRecording && isStopping) || (!isRecording && (!isCalibrated || (isCameraAvailable && !isCameraReady)))}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View style={{ pointerEvents: 'none', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {isStopping ? (
                <Text style={styles.recordButtonText}>Stopping...</Text>
              ) : isRecording ? (
                <>
                  <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
                  <Text style={styles.recordButtonText}>Stop</Text>
                </>
              ) : (
                <>
                  <Play size={24} color="#FFFFFF" fill="#FFFFFF" />
                  <Text style={styles.recordButtonText}>Record</Text>
                </>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.flipButton, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
            onPress={toggleCameraFacing}
          >
            <Text style={styles.flipButtonText}>Flip</Text>
          </TouchableOpacity>
        </View>

        {/* Recording indicator */}
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText}>REC</Text>
          </View>
        )}
        
        {/* Camera ready indicator (for debugging) */}
        {!isCameraReady && isCameraAvailable && !isRecording && (
          <View style={styles.cameraReadyIndicator}>
            <Text style={styles.cameraReadyText}>Initializing camera...</Text>
          </View>
        )}
      </View>
        
        {/* Post-Recording Menu Modal */}
        <Modal
          visible={showPostRecordingMenu}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowPostRecordingMenu(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => {
                  setShowPostRecordingMenu(false);
                  setShowReplay(false);
                  setRecordingUri(null);
                }}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
              
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Recording Complete
              </Text>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    setShowReplay(true);
                    setShowPostRecordingMenu(false);
                  }}
                >
                  <Play size={24} color="#FFFFFF" />
                  <Text style={styles.modalButtonText}>Watch Replay</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                  onPress={async () => {
                    if (recordingUri) {
                      try {
                        // Determine export quality based on subscription
                        const exportQuality = user?.hasActiveSubscription ? 'high' : '720p';
                        const message = exportQuality === '720p' 
                          ? 'Check out my drift session! (720p export with GHOSTLINE stamp)'
                          : 'Check out my drift session!';
                        
                        await Share.share({
                          message,
                          url: recordingUri,
                        });
                      } catch (error: any) {
                        Alert.alert('Share Error', error?.message || 'Failed to share video.');
                      }
                    } else {
                      Alert.alert('No Video', 'No video recording available to share.');
                    }
                  }}
                >
                  <Share2 size={24} color={colors.text} />
                  <Text style={[styles.modalButtonText, { color: colors.text }]}>Export</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
        
        {/* Video Replay Modal */}
        <Modal
          visible={showReplay}
          transparent={false}
          animationType="slide"
          onRequestClose={() => setShowReplay(false)}
        >
          <View style={[styles.replayContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.replayHeader, { backgroundColor: colors.surface }]}>
              <Text style={[styles.replayTitle, { color: colors.text }]}>Replay</Text>
              <TouchableOpacity
                style={styles.replayCloseButton}
                onPress={() => {
                  setShowReplay(false);
                  setShowPostRecordingMenu(true);
                  setIsPlaying(false);
                  setVideoPosition(0);
                }}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {/* GHOST Overlay Options Dropdown */}
            <View style={[styles.overlayOptionsContainer, { backgroundColor: colors.surface }]}>
              <TouchableOpacity
                style={[styles.overlayOptionsButton, { backgroundColor: colors.background }]}
                onPress={() => setShowOverlayOptions(!showOverlayOptions)}
              >
                <Text style={[styles.overlayOptionsLabel, { color: colors.text }]}>GHOST Overlay</Text>
                <ChevronDown size={20} color={colors.textSecondary} />
              </TouchableOpacity>

              {showOverlayOptions && (
                <View style={[styles.overlayOptionsList, { backgroundColor: colors.background }]}>
                  {[
                    { key: 'gpsMap', label: 'GPS Map' },
                    { key: 'speed', label: 'Speed' },
                    { key: 'angle', label: 'Angle' },
                    { key: 'duration', label: 'Duration' },
                    { key: 'gForce', label: 'G-Force' },
                    { 
                      key: 'ghostlineStamp', 
                      label: 'GHOSTLINE Stamp',
                      disabled: !user?.hasActiveSubscription, // Disabled for free users (always on)
                    },
                  ].map((option) => {
                    const isDisabled = option.disabled;
                    const isEnabled = overlayOptions[option.key as keyof typeof overlayOptions];
                    
                    return (
                      <TouchableOpacity
                        key={option.key}
                        style={[
                          styles.overlayOptionItem,
                          isDisabled && styles.overlayOptionItemDisabled
                        ]}
                        onPress={() => {
                          if (isDisabled) {
                            Alert.alert(
                              'Stamp Required',
                              'GHOSTLINE stamp is always enabled for free users. Upgrade to Pro to disable it.'
                            );
                            return;
                          }
                          setOverlayOptions(prev => ({
                            ...prev,
                            [option.key]: !prev[option.key as keyof typeof prev],
                          }));
                        }}
                        disabled={isDisabled}
                      >
                        {isEnabled ? (
                          <CheckSquare size={20} color={isDisabled ? colors.textSecondary : colors.primary} />
                        ) : (
                          <Square size={20} color={colors.textSecondary} />
                        )}
                        <Text style={[
                          styles.overlayOptionText, 
                          { 
                            color: isDisabled ? colors.textSecondary : colors.text,
                            opacity: isDisabled ? 0.6 : 1,
                          }
                        ]}>
                          {option.label}
                          {isDisabled && ' (Always On)'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {recordingUri ? (
              <ScrollView 
                style={styles.videoScrollContainer}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                {/* GPS Track Map Display - Show by default after recording */}
                {gpsPoints.length > 0 && (
                  <View style={[styles.gpsMapContainer, { backgroundColor: colors.surface }]}>
                    <View style={styles.gpsMapHeader}>
                      <Text style={[styles.gpsMapTitle, { color: colors.text }]}>GPS Track Map</Text>
                      <TouchableOpacity
                        style={[styles.gpsMapToggle, { backgroundColor: overlayOptions.gpsMap ? colors.primary : colors.background }]}
                        onPress={() => setOverlayOptions(prev => ({ ...prev, gpsMap: !prev.gpsMap }))}
                      >
                        <Text style={[styles.gpsMapToggleText, { color: overlayOptions.gpsMap ? '#FFFFFF' : colors.text }]}>
                          {overlayOptions.gpsMap ? 'Hide on Video' : 'Show on Video'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {isMapAvailable() ? (
                      <View style={styles.gpsMapWrapper}>
                        <MapView
                          ref={gpsMapRef}
                          style={styles.gpsMap}
                          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                          initialRegion={calculateGpsMapRegion() || undefined}
                          region={calculateGpsMapRegion() || undefined}
                          mapType="standard"
                          scrollEnabled={true}
                          zoomEnabled={true}
                          showsUserLocation={false}
                          showsMyLocationButton={false}
                          toolbarEnabled={false}
                        >
                          {/* GPS Track Line */}
                          {gpsPoints.length > 1 && Polyline && (
                            <Polyline
                              coordinates={gpsPoints.map(p => ({
                                latitude: p.latitude,
                                longitude: p.longitude,
                              }))}
                              strokeColor={colors.primary}
                              strokeWidth={3}
                            />
                          )}
                          
                          {/* Start Marker */}
                          {gpsPoints.length > 0 && Marker && (
                            <Marker
                              coordinate={gpsPoints[0]}
                              title="Start"
                              pinColor="green"
                            />
                          )}
                          
                          {/* End Marker */}
                          {gpsPoints.length > 1 && Marker && (
                            <Marker
                              coordinate={gpsPoints[gpsPoints.length - 1]}
                              title="End"
                              pinColor="red"
                            />
                          )}
                        </MapView>
                      </View>
                    ) : (
                      <View style={[styles.gpsMapPlaceholder, { backgroundColor: colors.background }]}>
                        <MapPin size={48} color={colors.primary} />
                        <Text style={[styles.gpsMapText, { color: colors.textSecondary }]}>
                          {gpsPoints.length} GPS points recorded
                        </Text>
                        {gpsPoints.length > 0 && (
                          <Text style={[styles.gpsMapCoords, { color: colors.textSecondary }]}>
                            Start: {gpsPoints[0].latitude.toFixed(6)}, {gpsPoints[0].longitude.toFixed(6)}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                )}

                {/* Video Player Container */}
                <View style={[styles.videoPlayerContainer, { backgroundColor: colors.surface }]}>
                  {Video && recordingUri ? (
                    <Video
                      ref={videoPlayerRef}
                      source={{ uri: recordingUri }}
                      style={styles.videoPlayer}
                      useNativeControls={false}
                      resizeMode="contain"
                      shouldPlay={isPlaying}
                      isLooping={false}
                      onLoad={(status: any) => {
                        console.log('Video loaded', { duration: status.durationMillis });
                        if (status.isLoaded) {
                          setVideoDuration(status.durationMillis || 0);
                        }
                      }}
                      onPlaybackStatusUpdate={(status: any) => {
                        if (status.isLoaded) {
                          const position = status.positionMillis || 0;
                          const duration = status.durationMillis || 0;
                          setVideoPosition(position);
                          setVideoDuration(duration);
                          setIsPlaying(status.isPlaying);
                          
                          // Sync telemetry with video position
                          if (duration > 0 && samples.length > 0) {
                            const sampleIndex = Math.floor((position / duration) * samples.length);
                            const clampedIndex = Math.min(Math.max(0, sampleIndex), samples.length - 1);
                            // Telemetry sync is handled in overlay data display below
                          }
                        }
                      }}
                    />
                  ) : (
                    <View style={[styles.videoPlayerPlaceholder, { backgroundColor: colors.background }]}>
                      <VideoIcon size={64} color={colors.primary} />
                      <Text style={[styles.videoPlayerText, { color: colors.text }]}>
                        Video Player
                      </Text>
                      {recordingUri ? (
                        <>
                          <Text style={[styles.videoPlayerNote, { color: colors.textSecondary }]}>
                            {recordingUri.substring(0, 60)}...
                          </Text>
                          <Text style={[styles.videoPlayerNote, { color: colors.textSecondary, fontSize: 12, marginTop: 8 }]}>
                            {Video ? 'Loading video...' : 'Note: Full video playback requires expo-av package'}
                          </Text>
                        </>
                      ) : (
                        <Text style={[styles.videoPlayerNote, { color: colors.textSecondary, fontSize: 12, marginTop: 8 }]}>
                          No video available
                        </Text>
                      )}
                    </View>
                  )}

                  {/* GPS Map Overlay on Video */}
                  {overlayOptions.gpsMap && gpsPoints.length > 1 && (
                    <View style={styles.gpsMapOverlay}>
                      {isMapAvailable() && MapView && (
                        <MapView
                          style={styles.gpsMapOverlayMap}
                          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                          initialRegion={calculateGpsMapRegion() || undefined}
                          region={calculateGpsMapRegion() || undefined}
                          mapType="standard"
                          scrollEnabled={false}
                          zoomEnabled={false}
                          pitchEnabled={false}
                          rotateEnabled={false}
                          toolbarEnabled={false}
                          showsUserLocation={false}
                          showsMyLocationButton={false}
                        >
                          {Polyline && (
                            <Polyline
                              coordinates={gpsPoints.map(p => ({
                                latitude: p.latitude,
                                longitude: p.longitude,
                              }))}
                              strokeColor={colors.primary}
                              strokeWidth={2}
                            />
                          )}
                          {gpsPoints.length > 0 && Marker && (
                            <Marker
                              coordinate={gpsPoints[0]}
                              pinColor="green"
                            />
                          )}
                          {gpsPoints.length > 1 && Marker && (
                            <Marker
                              coordinate={gpsPoints[gpsPoints.length - 1]}
                              pinColor="red"
                            />
                          )}
                        </MapView>
                      )}
                    </View>
                  )}

                  {/* Overlay Data Display (when options are selected) */}
                  {(overlayOptions.speed || overlayOptions.angle || overlayOptions.duration || overlayOptions.gForce) && samples.length > 0 && (
                    <View style={[styles.overlayDataContainer, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
                      {overlayOptions.speed && (
                        <View style={styles.overlayDataItem}>
                          <Text style={styles.overlayDataLabel}>SPEED</Text>
                          <Text style={styles.overlayDataValue}>
                            {(() => {
                              if (samples.length === 0) return '0 MPH';
                              if (videoDuration > 0 && videoPosition > 0) {
                                const sampleIndex = Math.floor((videoPosition / videoDuration) * samples.length);
                                const clampedIndex = Math.min(Math.max(0, sampleIndex), samples.length - 1);
                                return `${msToMph(samples[clampedIndex].speed).toFixed(0)} MPH`;
                              }
                              return `${msToMph(samples[0].speed).toFixed(0)} MPH`;
                            })()}
                          </Text>
                        </View>
                      )}
                      {overlayOptions.angle && (
                        <View style={styles.overlayDataItem}>
                          <Text style={styles.overlayDataLabel}>ANGLE</Text>
                          <Text style={styles.overlayDataValue}>
                            {(() => {
                              if (samples.length === 0) return '0°';
                              if (videoDuration > 0 && videoPosition > 0) {
                                const sampleIndex = Math.floor((videoPosition / videoDuration) * samples.length);
                                const clampedIndex = Math.min(Math.max(0, sampleIndex), samples.length - 1);
                                return `${radToDeg(Math.abs(samples[clampedIndex].driftAngle)).toFixed(0)}°`;
                              }
                              return `${radToDeg(Math.abs(samples[0].driftAngle)).toFixed(0)}°`;
                            })()}
                          </Text>
                        </View>
                      )}
                      {overlayOptions.duration && (
                        <View style={styles.overlayDataItem}>
                          <Text style={styles.overlayDataLabel}>DURATION</Text>
                          <Text style={styles.overlayDataValue}>
                            {(() => {
                              if (samples.length === 0) return '0:00';
                              if (videoDuration > 0 && videoPosition > 0) {
                                const sampleIndex = Math.floor((videoPosition / videoDuration) * samples.length);
                                const clampedIndex = Math.min(Math.max(0, sampleIndex), samples.length - 1);
                                const time = samples[clampedIndex].t;
                                return `${Math.floor(time / 60)}:${Math.floor(time % 60).toString().padStart(2, '0')}`;
                              }
                              const time = samples[0].t;
                              return `${Math.floor(time / 60)}:${Math.floor(time % 60).toString().padStart(2, '0')}`;
                            })()}
                          </Text>
                        </View>
                      )}
                      {overlayOptions.gForce && (
                        <View style={styles.overlayDataItem}>
                          <Text style={styles.overlayDataLabel}>G-FORCE</Text>
                          <Text style={styles.overlayDataValue}>
                            {(() => {
                              if (samples.length === 0) return '0.0G';
                              if (videoDuration > 0 && videoPosition > 0) {
                                const sampleIndex = Math.floor((videoPosition / videoDuration) * samples.length);
                                const clampedIndex = Math.min(Math.max(0, sampleIndex), samples.length - 1);
                                return `${Math.abs(samples[clampedIndex].latG / 9.81).toFixed(1)}G`;
                              }
                              return `${Math.abs(samples[0].latG / 9.81).toFixed(1)}G`;
                            })()}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}

                  {/* GHOSTLINE CLUB Stamp - Always visible for free users, optional for pro */}
                  {overlayOptions.ghostlineStamp && (
                    <View style={styles.ghostlineStamp}>
                      <Text style={styles.ghostlineStampText}>GHOSTLINE</Text>
                      <Text style={styles.ghostlineStampSubtext}>CLUB</Text>
                    </View>
                  )}
                </View>

                {/* Video Controls */}
                <View style={[styles.videoControls, { backgroundColor: colors.surface }]}>
                  <TouchableOpacity
                    style={[styles.playPauseButton, { backgroundColor: colors.primary }]}
                    onPress={async () => {
                      if (Video && videoPlayerRef.current) {
                        try {
                          if (isPlaying) {
                            await videoPlayerRef.current.pauseAsync();
                          } else {
                            await videoPlayerRef.current.playAsync();
                          }
                        } catch (error) {
                          console.error('Error controlling video:', error);
                        }
                      } else {
                        setIsPlaying(!isPlaying);
                      }
                    }}
                  >
                    {isPlaying ? (
                      <Pause size={24} color="#FFFFFF" />
                    ) : (
                      <Play size={24} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                  
                  <View style={styles.sliderContainer}>
                    <TouchableOpacity
                      style={[styles.sliderTrack, { backgroundColor: colors.background }]}
                      onPress={(e) => {
                        if (videoDuration > 0 && Video && videoPlayerRef.current) {
                          const { locationX } = e.nativeEvent;
                          // Use Dimensions or a fixed width for slider calculation
                          const trackWidth = width * 0.6 || 300; // Approximate slider width
                          const percentage = Math.max(0, Math.min(1, locationX / trackWidth));
                          const newPosition = percentage * videoDuration;
                          
                          videoPlayerRef.current.setPositionAsync(newPosition).catch((error: any) => {
                            console.error('Error seeking video:', error);
                          });
                        }
                      }}
                      activeOpacity={1}
                    >
                      <View 
                        style={[
                          styles.sliderFill, 
                          { 
                            backgroundColor: colors.primary,
                            width: videoDuration > 0 ? `${(videoPosition / videoDuration) * 100}%` : '0%',
                          }
                        ]} 
                      />
                      <View
                        style={[
                          styles.sliderThumb,
                          {
                            backgroundColor: colors.primary,
                            left: videoDuration > 0 ? `${(videoPosition / videoDuration) * 100}%` : '0%',
                          }
                        ]}
                      />
                    </TouchableOpacity>
                  </View>
                  
                  <Text style={[styles.videoTime, { color: colors.textSecondary }]}>
                    {formatTime(Math.floor(videoPosition / 1000))} / {formatTime(Math.floor(videoDuration / 1000))}
                  </Text>
                </View>

                {/* Export Button */}
                <View style={[styles.exportContainer, { backgroundColor: colors.surface }]}>
                  <TouchableOpacity
                    style={[styles.exportButton, { backgroundColor: colors.primary }]}
                    onPress={async () => {
                      if (!recordingUri) {
                        Alert.alert('No Video', 'No video recording available to export.');
                        return;
                      }
                      
                      try {
                        const isPro = user?.hasActiveSubscription;
                        const exportQuality = isPro ? '1080p' : '720p';
                        const hasStamp = !isPro; // Free users get stamp
                        
                        console.log('Exporting video', { 
                          uri: recordingUri, 
                          quality: exportQuality,
                          hasStamp,
                          isPro 
                        });
                        
                        const message = hasStamp
                          ? `Check out my drift session! 🏎️\n\nExported at ${exportQuality} with GHOSTLINE stamp.`
                          : `Check out my drift session! 🏎️\n\nExported at ${exportQuality}.`;
                        
                        await Share.share({
                          message,
                          url: recordingUri,
                          title: 'GHOSTLINE Drift Session',
                        });
                        
                        console.log('Video shared successfully');
                      } catch (error: any) {
                        console.error('Share error:', error);
                        Alert.alert(
                          'Export Error', 
                          error?.message || 'Failed to export video. Please try again.'
                        );
                      }
                    }}
                  >
                    <Share2 size={24} color="#FFFFFF" />
                    <Text style={styles.exportButtonText}>
                      Export {user?.hasActiveSubscription ? '(1080p)' : '(720p + Stamp)'}
                    </Text>
                  </TouchableOpacity>
                  
                  <Text style={[styles.exportNote, { color: colors.textSecondary }]}>
                    {user?.hasActiveSubscription 
                      ? 'Pro users: Export at full recording quality (1080p) without watermark.'
                      : 'Free users: Export at 720p with GHOSTLINE stamp. Upgrade to Pro for 1080p without stamp.'}
                  </Text>
                  {!user?.hasActiveSubscription && (
                    <Text style={[styles.exportNote, { color: colors.warning || '#F59E0B', marginTop: 4, fontSize: 11 }]}>
                      Note: Video quality processing will be applied in a future update.
                    </Text>
                  )}
                </View>
              </ScrollView>
            ) : (
              <View style={styles.videoContainer}>
                <Text style={[styles.videoPlaceholder, { color: colors.textSecondary }]}>
                  No video recording available
                </Text>
              </View>
            )}
          </View>
        </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 100,
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  camera: {
    flex: 1,
  },
  cameraPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    pointerEvents: 'box-none', // Allow touches to pass through to camera
  },
  overlayBar: {
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  overlayRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  overlayItem: {
    alignItems: 'center',
  },
  overlayLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  overlayValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 16,
    pointerEvents: 'auto',
    zIndex: 1000,
  },
  calibrateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  calibrateButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  recordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    minWidth: 140,
    justifyContent: 'center',
    pointerEvents: 'auto',
    zIndex: 1001,
  },
  recordButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  flipButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  flipButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  recordingIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  recordingText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  gpsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 10,
    pointerEvents: 'auto', // Ensure GPS overlay is touchable if needed
  },
  gpsDataBox: {
    padding: 12,
    borderRadius: 8,
    minWidth: 200,
    maxWidth: 280,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  gpsLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  gpsValue: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  gpsMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  gpsMetric: {
    flex: 1,
    alignItems: 'center',
  },
  gpsMetricLabel: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  gpsMetricValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 32,
    marginTop: 8,
  },
  modalButtons: {
    width: '100%',
    gap: 16,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  replayContainer: {
    flex: 1,
  },
  replayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 50,
  },
  replayTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  replayCloseButton: {
    padding: 8,
  },
  videoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  videoPlaceholder: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  videoNote: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  cameraReadyIndicator: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -100 }, { translateY: -20 }],
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    zIndex: 1000,
  },
  cameraReadyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  overlayOptionsContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  overlayOptionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
  },
  overlayOptionsLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  overlayOptionsList: {
    marginTop: 8,
    borderRadius: 8,
    padding: 8,
  },
  overlayOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 6,
  },
  overlayOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  overlayOptionItemDisabled: {
    opacity: 0.6,
  },
  gpsMapContainer: {
    padding: 16,
    marginBottom: 16,
  },
  gpsMapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  gpsMapTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  gpsMapToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gpsMapToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gpsMapWrapper: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
  },
  gpsMap: {
    width: '100%',
    height: '100%',
  },
  gpsMapPlaceholder: {
    height: 200,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsMapText: {
    fontSize: 14,
    marginTop: 12,
  },
  gpsMapCoords: {
    fontSize: 10,
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  gpsMapOverlay: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 120,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#007AFF',
    backgroundColor: 'rgba(0,0,0,0.8)',
    zIndex: 100,
  },
  gpsMapOverlayMap: {
    width: '100%',
    height: '100%',
  },
  videoScrollContainer: {
    flex: 1,
  },
  videoPlayerContainer: {
    height: 300,
    position: 'relative',
    marginBottom: 16,
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  videoPlayerPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlayerText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
  },
  videoPlayerNote: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  overlayDataContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  overlayDataItem: {
    alignItems: 'flex-end',
  },
  overlayDataLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 2,
  },
  overlayDataValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  ghostlineStamp: {
    position: 'absolute',
    bottom: 16,
    right: 16, // Changed from left to right for bottom-right position
    backgroundColor: 'rgba(0,0,0,0.85)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000, // Ensure stamp is on top
  },
  ghostlineStampText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  ghostlineStampSubtext: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 2,
    opacity: 0.9,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  videoControls: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  playPauseButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderContainer: {
    flex: 1,
    height: 40,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrack: {
    height: 4,
    borderRadius: 2,
    position: 'relative',
  },
  sliderFill: {
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  sliderThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    position: 'absolute',
    top: -8,
    marginLeft: -10,
  },
  videoTime: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 80,
    textAlign: 'right',
  },
  exportContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    borderRadius: 12,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  exportNote: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  cameraLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cameraLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    borderRadius: 16,
    minWidth: 200,
    gap: 16,
  },
  cameraLoadingText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  cameraLoadingSubtext: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '400',
    textAlign: 'center',
    opacity: 0.8,
  },
});

// Helper function to format time (removed - using inline function above)
