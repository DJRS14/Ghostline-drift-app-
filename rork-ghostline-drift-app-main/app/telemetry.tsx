import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
  Modal,
  Share,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { 
  Play, 
  Square, 
  Gauge,
  X,
  Share2,
  MapPin,
} from 'lucide-react-native';
import { MapView, Marker, Polyline, PROVIDER_GOOGLE, isMapAvailable } from '@/utils/maps';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTelemetryRecording } from '@/hooks/useTelemetryRecording';
import { msToMph, radToDeg } from '@/utils/telemetry';
import { saveRun } from '@/services/runStorage';
import { submitToLeaderboard } from '@/services/api';
import { getCardWidth, getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';

const log = createLogger('Telemetry');

export default function TelemetryScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(12); // Reduced padding for more compact layout
  const dataCardWidth = getCardWidth(padding, 12, width);

  const {
    isCalibrated,
    isRecording,
    currentTelemetry,
    samples,
    handleCalibrate,
    startRecording,
    stopRecording,
    getRunResult,
  } = useTelemetryRecording('solo', 'manual');

  const [showPostRecordingMenu, setShowPostRecordingMenu] = useState(false);
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording, pulseAnim]);

  const [saveError, setSaveError] = useState<string | null>(null);

  const handleToggleRecording = useCallback(async () => {
    if (!isCalibrated) {
      return;
    }
    
    if (!isRecording) {
      log.info('Starting telemetry recording');
      startRecording();
    } else {
      log.info('Stopping telemetry recording');
      stopRecording();
      const result = getRunResult();
      if (result) {
        try {
          setSaveError(null);
          log.info('Saving telemetry run', { runId: result.id });
          await saveRun(result);
          if (result.soloScore) {
            try {
              log.info('Submitting to leaderboard', { score: result.soloScore.totalScore });
              await submitToLeaderboard(result.id, 'global', result.soloScore.totalScore);
            } catch (leaderboardError: any) {
              log.warn('Failed to submit to leaderboard', leaderboardError);
              // Don't block UI - leaderboard submission is secondary
            }
          }
          log.info('Telemetry run saved successfully');
        } catch (error: any) {
          log.error('Failed to save run', error);
          setSaveError(error?.message || 'Failed to save run');
          Alert.alert('Error', error?.message || 'Failed to save run. Please try again.');
        }
      }
      setShowPostRecordingMenu(true);
    }
  }, [isCalibrated, isRecording, startRecording, stopRecording, getRunResult]);

  // Get GPS track coordinates from samples (only when recording)
  const gpsTrack = isRecording && samples.length > 0
    ? samples
        .filter(s => s.latitude !== undefined && s.longitude !== undefined)
        .map(s => ({ lat: s.latitude!, lon: s.longitude! }))
    : [];

  const dataCards = currentTelemetry ? [
    { label: 'Speed', value: msToMph(currentTelemetry.speed).toFixed(0), unit: 'mph', color: colors.primary },
    { label: 'Angle', value: radToDeg(Math.abs(currentTelemetry.driftAngle)).toFixed(0), unit: '°', color: "#FFFFFF" },
    { label: 'G-Force', value: (Math.abs(currentTelemetry.latG) / 9.81).toFixed(1), unit: 'g', color: colors.primary },
    { label: 'Yaw Rate', value: radToDeg(Math.abs(currentTelemetry.yawRate)).toFixed(1), unit: '°/s', color: "#FFFFFF" },
  ] : [];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}>
        {!isCalibrated && (
          <View style={[styles.calibrationCard, { backgroundColor: colors.surface, padding: padding }]}>
            <Gauge size={getResponsiveFontSize(32)} color={colors.primary} strokeWidth={2} />
            <Text style={[styles.calibrationTitle, { color: colors.text, fontSize: getResponsiveFontSize(16) }]}>
              Calibration Required
            </Text>
            <TouchableOpacity
              style={[styles.calibrateButton, { backgroundColor: colors.primary, paddingHorizontal: padding, paddingVertical: padding * 0.75 }]}
              onPress={handleCalibrate}
            >
              <Text style={[styles.calibrateButtonText, { fontSize: getResponsiveFontSize(14) }]}>Calibrate</Text>
            </TouchableOpacity>
          </View>
        )}

        {isCalibrated && (
          <>
            <View style={[styles.dataGrid, { paddingHorizontal: padding, gap: 12 }]}>
              {dataCards.map((card, index) => (
                <View
                  key={index}
                  style={[
                    styles.dataCard,
                    { 
                      backgroundColor: colors.surface,
                      borderLeftColor: card.color,
                      width: dataCardWidth,
                      padding: padding * 0.75,
                    },
                  ]}
                >
                  <Text style={[styles.dataLabel, { color: colors.textSecondary, fontSize: getResponsiveFontSize(10) }]}>
                    {card.label}
                  </Text>
                  <Text style={[styles.dataValue, { color: colors.text, fontSize: getResponsiveFontSize(20) }]}>
                    {card.value}
                    <Text style={[styles.dataUnit, { color: colors.textSecondary, fontSize: getResponsiveFontSize(12) }]}>
                      {' '}{card.unit}
                    </Text>
                  </Text>
                </View>
              ))}
            </View>

            <View style={[styles.mapContainer, { backgroundColor: colors.surface, margin: padding, padding: padding * 0.75 }]}>
              <View style={styles.mapHeader}>
                <MapPin size={getResponsiveFontSize(16)} color={colors.primary} strokeWidth={2} />
                <Text style={[styles.mapTitle, { color: colors.text, fontSize: getResponsiveFontSize(14) }]}>
                  GPS Track
                </Text>
              </View>
              {gpsTrack.length > 0 && isMapAvailable() ? (
                <View style={styles.mapContent}>
                  <MapView
                    style={styles.map}
                    provider={PROVIDER_GOOGLE}
                    initialRegion={{
                      latitude: gpsTrack[0].lat,
                      longitude: gpsTrack[0].lon,
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    }}
                  >
                    <Polyline
                      coordinates={gpsTrack.map(p => ({ latitude: p.lat, longitude: p.lon }))}
                      strokeColor={colors.primary}
                      strokeWidth={3}
                    />
                    {gpsTrack.length > 0 && (
                      <Marker
                        coordinate={{ latitude: gpsTrack[0].lat, longitude: gpsTrack[0].lon }}
                        title="Start"
                        pinColor={colors.success || '#4CAF50'}
                      />
                    )}
                    {gpsTrack.length > 1 && (
                      <Marker
                        coordinate={{ latitude: gpsTrack[gpsTrack.length - 1].lat, longitude: gpsTrack[gpsTrack.length - 1].lon }}
                        title="Current"
                        pinColor={colors.primary}
                      />
                    )}
                  </MapView>
                  <Text style={[styles.mapInfo, { color: colors.textSecondary, fontSize: getResponsiveFontSize(10) }]}>
                    {gpsTrack.length} GPS points
                  </Text>
                </View>
              ) : gpsTrack.length > 0 ? (
                <View style={styles.mapContent}>
                  <Text style={[styles.mapInfo, { color: colors.textSecondary, fontSize: getResponsiveFontSize(12) }]}>
                    {gpsTrack.length} GPS points recorded
                  </Text>
                  {currentTelemetry && currentTelemetry.latitude && currentTelemetry.longitude && (
                    <Text style={[styles.mapCoords, { color: colors.textSecondary, fontSize: getResponsiveFontSize(10) }]}>
                      {currentTelemetry.latitude.toFixed(6)}, {currentTelemetry.longitude.toFixed(6)}
                    </Text>
                  )}
                </View>
              ) : (
                <View style={styles.mapPlaceholder}>
                  <Text style={[styles.mapText, { color: colors.textSecondary, fontSize: getResponsiveFontSize(11) }]}>
                    {isRecording ? 'Recording GPS track...' : 'No GPS data yet'}
                  </Text>
                </View>
              )}
            </View>

            {isRecording && (
              <View style={[styles.recordingInfo, { backgroundColor: colors.primary, marginHorizontal: padding }]}>
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <View style={styles.recordingDot} />
                </Animated.View>
                <Text style={[styles.recordingText, { fontSize: getResponsiveFontSize(12) }]}>
                  Recording in progress...
                </Text>
              </View>
            )}
          </>
        )}
      </View>

      <View style={[styles.controlsContainer, { backgroundColor: colors.surface, paddingBottom: insets.bottom, paddingHorizontal: padding, paddingTop: padding }]}>
        <TouchableOpacity
          style={[
            styles.recordButton,
            { 
              backgroundColor: isRecording ? colors.error : colors.primary,
              opacity: isCalibrated ? 1 : 0.5,
            },
          ]}
          onPress={handleToggleRecording}
          disabled={!isCalibrated}
        >
          {isRecording ? (
            <Square size={getResponsiveFontSize(24)} color="#FFFFFF" fill="#FFFFFF" />
          ) : (
            <Play size={getResponsiveFontSize(24)} color="#FFFFFF" fill="#FFFFFF" />
          )}
          <Text style={[styles.recordButtonText, { fontSize: getResponsiveFontSize(16) }]}>
            {isRecording ? 'Stop Recording' : 'Start Recording'}
          </Text>
        </TouchableOpacity>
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
              }}
            >
              <X size={24} color={colors.text} />
            </TouchableOpacity>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setShowPostRecordingMenu(false);
                  // Start new run - reset state
                  // The hook will handle this on next startRecording call
                }}
              >
                <Play size={24} color="#FFFFFF" />
                <Text style={styles.modalButtonText}>Start New Run</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                onPress={() => {
                  setShowPostRecordingMenu(false);
                  router.push('/history');
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>View Run</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                onPress={async () => {
                  const result = getRunResult();
                  if (result) {
                    try {
                      // Export/share run data
                      await Share.share({
                        message: `Check out my drift run!\nScore: ${result.soloScore?.totalScore || 0}\nDuration: ${result.duration.toFixed(1)}s`,
                      });
                    } catch (error: any) {
                      console.error('Share error:', error);
                    }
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  calibrationCard: {
    alignItems: 'center',
    borderRadius: 12,
    marginBottom: 16,
    marginHorizontal: 16,
  },
  calibrationTitle: {
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 12,
  },
  calibrateButton: {
    borderRadius: 8,
  },
  calibrateButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  dataCard: {
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  dataLabel: {
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  dataValue: {
    fontWeight: '800',
  },
  dataUnit: {
    fontWeight: '400',
  },
  mapContainer: {
    borderRadius: 12,
    marginBottom: 12,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  mapTitle: {
    fontWeight: '700',
  },
  mapContent: {
    minHeight: 120,
    maxHeight: 150,
    borderRadius: 8,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    height: 120,
  },
  mapPlaceholder: {
    minHeight: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapText: {
    textAlign: 'center',
  },
  mapInfo: {
    marginBottom: 4,
  },
  mapCoords: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  recordingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 8,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  recordingText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  recordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    borderRadius: 12,
  },
  recordButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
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
});
