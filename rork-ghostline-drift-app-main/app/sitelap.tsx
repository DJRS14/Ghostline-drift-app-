import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  TextInput,
  useWindowDimensions,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  MapPin,
  Play,
  Square,
  Check,
  X,
  Save,
  Grid,
  Flag,
  Circle,
  Zap,
  Heart,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTelemetryRecording } from '@/hooks/useTelemetryRecording';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { Layout, saveLayoutLocal, likeLayout } from '@/services/layoutStorage';
import { TrackConfig } from '@/utils/onlineScoring';
import { MapView, Marker, Polyline, PROVIDER_GOOGLE, isMapAvailable } from '@/utils/maps';
import { createLogger } from '@/utils/logger';

const log = createLogger('SightLap');

type ZoneType = 'grid_box' | 'start_line' | 'finish_line' | 'inner_clip' | 'outer_clip' | 'decel_zone';

interface Zone {
  type: ZoneType;
  coordinates: { latitude: number; longitude: number };
  timestamp: number;
}

export default function SightLapScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(24);

  const [isRecording, setIsRecording] = useState(false);
  const [gpsPoints, setGpsPoints] = useState<Array<{ latitude: number; longitude: number; timestamp: number }>>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [selectedZoneType, setSelectedZoneType] = useState<ZoneType | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [layoutName, setLayoutName] = useState('');
  const [showCompletePrompt, setShowCompletePrompt] = useState(false);
  const [savedLayoutId, setSavedLayoutId] = useState<string | null>(null);
  const [layoutLikes, setLayoutLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const mapRef = useRef<any>(null);

  // Calculate map region to fit all GPS points
  const calculateMapRegion = () => {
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

  // Fit map to all coordinates when GPS points change
  useEffect(() => {
    if (mapRef.current && gpsPoints.length > 0 && isMapAvailable()) {
      const allCoordinates = [
        ...gpsPoints.map(p => ({ latitude: p.latitude, longitude: p.longitude })),
        ...zones.map(z => z.coordinates),
      ];
      
      if (allCoordinates.length > 0 && mapRef.current.fitToCoordinates) {
        setTimeout(() => {
          try {
            mapRef.current.fitToCoordinates(allCoordinates, {
              edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
              animated: true,
            });
          } catch (error) {
            log.warn('Failed to fit map to coordinates:', error);
          }
        }, 100);
      }
    }
  }, [gpsPoints.length, zones.length]);

  const {
    isCalibrated,
    isRecording: isTelemetryRecording,
    currentTelemetry,
    handleCalibrate,
    startRecording: startTelemetryRecording,
    stopRecording: stopTelemetryRecording,
  } = useTelemetryRecording('solo', 'manual');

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

  const handleStartRecording = async () => {
    if (!isCalibrated) {
      Alert.alert('Calibration Required', 'Please calibrate your device first.');
      return;
    }

    try {
      setIsRecording(true);
      setGpsPoints([]);
      setZones([]);
      startTelemetryRecording();
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to start recording');
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    stopTelemetryRecording();
    setShowCompletePrompt(true);
  };

  const handleComplete = () => {
    setShowCompletePrompt(false);
    // GPS data is already collected in gpsPoints
  };

  const handleZoneClick = (latitude: number, longitude: number) => {
    if (!selectedZoneType) {
      Alert.alert('Select Zone Type', 'Please select a zone type from the bottom bar first.');
      return;
    }

    log.info('Adding zone', { type: selectedZoneType, lat: latitude, lng: longitude });

    // Check if start and finish are required (only one allowed)
    if (selectedZoneType === 'start_line' || selectedZoneType === 'finish_line' || selectedZoneType === 'grid_box') {
      const existingZone = zones.find(z => z.type === selectedZoneType);
      if (existingZone) {
        // Update existing zone
        setZones(prev => prev.map(z => 
          z.type === selectedZoneType 
            ? { ...z, coordinates: { latitude, longitude }, timestamp: Date.now() }
            : z
        ));
        log.info('Updated existing zone', { type: selectedZoneType });
      } else {
        // Add new zone
        setZones(prev => {
          const newZones = [...prev, {
            type: selectedZoneType,
            coordinates: { latitude, longitude },
            timestamp: Date.now(),
          }];
          log.info('Added new zone', { type: selectedZoneType, totalZones: newZones.length });
          return newZones;
        });
      }
    } else {
      // Add new zone (can have multiple inner/outer clips, decel zones)
      setZones(prev => {
        const newZones = [...prev, {
          type: selectedZoneType,
          coordinates: { latitude, longitude },
          timestamp: Date.now(),
        }];
        log.info('Added new zone', { type: selectedZoneType, totalZones: newZones.length });
        return newZones;
      });
    }

    // Keep zone type selected for multiple marks (except for single zones)
    if (selectedZoneType === 'start_line' || selectedZoneType === 'finish_line' || selectedZoneType === 'grid_box') {
      setSelectedZoneType(null);
    }
    
    // Provide user feedback
    log.info('Zone marked successfully', { type: selectedZoneType, totalZones: zones.length + 1 });
  };

  const handleMapPress = (event: any) => {
    log.info('Map pressed', { hasSelectedZoneType: !!selectedZoneType, event: event.nativeEvent });
    
    if (!selectedZoneType) {
      Alert.alert(
        'Select Zone Type',
        'Please select a zone type from the bottom bar first, then tap on the map to mark its location.',
        [{ text: 'OK' }]
      );
      return;
    }
    
    // Handle different event structures from react-native-maps
    const coordinate = event.nativeEvent?.coordinate || event.nativeEvent?.coordinate || event.coordinate;
    
    if (coordinate && coordinate.latitude !== undefined && coordinate.longitude !== undefined) {
      log.info('Zone click', { type: selectedZoneType, lat: coordinate.latitude, lng: coordinate.longitude });
      handleZoneClick(coordinate.latitude, coordinate.longitude);
      
      // Provide visual feedback (optional haptic feedback)
      if (Platform.OS !== 'web') {
        try {
          const Haptics = require('expo-haptics').default;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch (e) {
          // Haptics not available, ignore
        }
      }
    } else {
      log.warn('Map press event missing coordinate', { event: event.nativeEvent, fullEvent: event });
      Alert.alert('Error', 'Could not get coordinates from map tap. Please try again.');
    }
  };

  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleLikeLayout = async () => {
    if (!savedLayoutId) {
      Alert.alert('No Layout', 'Please save the layout first before liking it.');
      return;
    }
    
    if (hasLiked) {
      Alert.alert('Already Liked', 'You have already liked this layout.');
      return;
    }
    
    try {
      log.info('Liking layout', { layoutId: savedLayoutId });
      await likeLayout(savedLayoutId);
      const newLikes = layoutLikes + 1;
      setLayoutLikes(newLikes);
      setHasLiked(true);
      log.info('Layout liked successfully', { newLikes });
      // Show success feedback (optional, can be removed if too noisy)
      // Alert.alert('Liked!', 'Layout liked successfully.');
    } catch (error: any) {
      log.error('Failed to like layout', error);
      Alert.alert('Error', error?.message || 'Failed to like layout. Please try again.');
    }
  };

  const handleSave = async () => {
    if (!layoutName.trim()) {
      Alert.alert('Name Required', 'Please enter a name for this layout.');
      return;
    }

    // Check if start and finish lines are marked
    const hasStart = zones.some(z => z.type === 'start_line');
    const hasFinish = zones.some(z => z.type === 'finish_line');

    if (!hasStart || !hasFinish) {
      Alert.alert('Required Zones', 'Start line and Finish line must be marked before saving.');
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    try {
      log.info('Saving layout', { name: layoutName.trim(), zonesCount: zones.length });
      // Create track config from zones
      const startZone = zones.find(z => z.type === 'start_line');
      const endZone = zones.find(z => z.type === 'finish_line');
      const tempLayoutId = `layout_${Date.now()}`;
      const trackConfig: TrackConfig = {
        id: tempLayoutId,
        name: layoutName || 'Temp Layout',
        startZone: startZone && startZone.coordinates ? {
          type: 'circle',
          center: { lat: startZone.coordinates.latitude, lon: startZone.coordinates.longitude },
          radius: 50, // Default radius in meters
        } : {
          type: 'circle',
          center: { lat: 0, lon: 0 },
          radius: 50,
        },
        endZone: endZone && endZone.coordinates ? {
          type: 'circle',
          center: { lat: endZone.coordinates.latitude, lon: endZone.coordinates.longitude },
          radius: 50, // Default radius in meters
        } : {
          type: 'circle',
          center: { lat: 0, lon: 0 },
          radius: 50,
        },
        clippingZones: [
          ...zones.filter(z => z.type === 'inner_clip').map(z => ({
            type: 'inner' as const,
            position: z.coordinates ? { lat: z.coordinates.latitude, lon: z.coordinates.longitude } : { lat: 0, lon: 0 },
            radius: 50,
            weight: 1.0,
          })),
          ...zones.filter(z => z.type === 'outer_clip').map(z => ({
            type: 'outer' as const,
            position: z.coordinates ? { lat: z.coordinates.latitude, lon: z.coordinates.longitude } : { lat: 0, lon: 0 },
            radius: 50,
            weight: 1.0,
          })),
        ],
        idealPath: zones.filter(z => z.type === 'grid_box' && z.coordinates).map(z => ({
          lat: z.coordinates!.latitude,
          lon: z.coordinates!.longitude,
        })),
      };

      // Get current event from user status
      const currentEventId = user?.current_event_id;
      const currentEventName = currentEventId ? `Event ${currentEventId}` : undefined;

      const layout: Layout = {
        id: `layout_${Date.now()}`,
        name: layoutName.trim(),
        eventId: currentEventId,
        eventName: currentEventName,
        trackConfig,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        likes: 0,
        createdBy: user?.id,
      };

      await saveLayoutLocal(layout);
      setSavedLayoutId(layout.id);
      setLayoutLikes(layout.likes || 0);
      log.info('Layout saved successfully', { layoutId: layout.id, name: layout.name, zonesCount: zones.length });
      Alert.alert(
        'Layout Saved!', 
        `"${layoutName}" has been saved successfully!\n\nYou can now like it or navigate back.`,
        [{ text: 'OK' }]
      );
      setShowSaveModal(false);
      setLayoutName('');
      // Don't navigate back immediately - allow user to like the layout
      
      // Reload layouts to verify it appears in list
      // This would typically be handled by the parent screen, but we can trigger a refresh
      log.info('Layout should now appear in layout list');
    } catch (error: any) {
      log.error('Failed to save layout', error);
      setSaveError(error?.message || 'Failed to save layout');
      Alert.alert('Error', error?.message || 'Failed to save layout');
    } finally {
      setIsSaving(false);
    }
  };

  const getZoneIcon = (type: ZoneType) => {
    switch (type) {
      case 'grid_box': return <Grid size={20} color={colors.primary} />;
      case 'start_line': return <Flag size={20} color={colors.success} />;
      case 'finish_line': return <Flag size={20} color={colors.error} />;
      case 'inner_clip': return <Circle size={20} color={colors.warning} />;
      case 'outer_clip': return <Circle size={20} color={colors.primary} />;
      case 'decel_zone': return <Zap size={20} color={colors.secondary} />;
    }
  };

  const getZoneLabel = (type: ZoneType) => {
    switch (type) {
      case 'grid_box': return 'Grid Box';
      case 'start_line': return 'Start Line';
      case 'finish_line': return 'Finish Line';
      case 'inner_clip': return 'Inner Clip';
      case 'outer_clip': return 'Outer Clip';
      case 'decel_zone': return 'Decel Zone';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Sight Lap</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {!isCalibrated && (
          <View style={[styles.calibrationCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.calibrationTitle, { color: colors.text }]}>
              Calibration Required
            </Text>
            <TouchableOpacity
              style={[styles.calibrateButton, { backgroundColor: colors.primary }]}
              onPress={handleCalibrate}
            >
              <Text style={styles.calibrateButtonText}>Calibrate Device</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isRecording && gpsPoints.length === 0 && (
          <View style={[styles.instructionCard, { backgroundColor: colors.surface }]}>
            <MapPin size={48} color={colors.primary} strokeWidth={2} />
            <Text style={[styles.instructionTitle, { color: colors.text }]}>
              Record Your Sight Lap
            </Text>
            <Text style={[styles.instructionText, { color: colors.textSecondary }]}>
              Drive your car without angle in the desired line of the layout. Start from the Grid Box and complete the course.
            </Text>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: colors.primary }]}
              onPress={handleStartRecording}
              disabled={!isCalibrated}
            >
              <Play size={24} color="#FFFFFF" />
              <Text style={styles.startButtonText}>Start Recording from Grid Box</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* GPS Track Map */}
        {gpsPoints.length > 0 && (
          <View style={[styles.mapContainer, { backgroundColor: colors.surface }]}>
            <View style={styles.mapHeader}>
              <Text style={[styles.mapTitle, { color: colors.text }]}>GPS Track Map</Text>
              {savedLayoutId && (
                <TouchableOpacity
                  style={[
                    styles.likeButton, 
                    { 
                      backgroundColor: hasLiked ? colors.error : colors.primary,
                      opacity: hasLiked ? 0.7 : 1,
                    }
                  ]}
                  onPress={handleLikeLayout}
                  disabled={hasLiked}
                  activeOpacity={0.7}
                >
                  <Heart 
                    size={18} 
                    color={hasLiked ? '#FFFFFF' : '#FFFFFF'} 
                    fill={hasLiked ? '#FFFFFF' : 'none'} 
                  />
                  <Text style={[styles.likeButtonText, { color: '#FFFFFF' }]}>
                    {layoutLikes}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {isMapAvailable() ? (
              <MapView
                ref={mapRef}
                style={styles.map}
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                initialRegion={calculateMapRegion() || undefined}
                region={calculateMapRegion() || undefined}
                onPress={handleMapPress}
                onLongPress={handleMapPress}
                mapType="standard"
                showsUserLocation={false}
                showsMyLocationButton={false}
                toolbarEnabled={false}
                scrollEnabled={true}
                zoomEnabled={true}
                pitchEnabled={false}
                rotateEnabled={false}
                loadingEnabled={true}
                loadingIndicatorColor={colors.primary}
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
                
                {/* Zone Markers */}
                {zones.map((zone, index) => (
                  Marker && (
                    <Marker
                      key={index}
                      coordinate={zone.coordinates}
                      title={getZoneLabel(zone.type)}
                      pinColor={
                        zone.type === 'start_line' ? 'green' :
                        zone.type === 'finish_line' ? 'red' :
                        zone.type === 'inner_clip' ? 'orange' :
                        zone.type === 'outer_clip' ? colors.primary :
                        zone.type === 'decel_zone' ? colors.secondary :
                        'gray'
                      }
                    />
                  )
                ))}
              </MapView>
            ) : (
              <View style={[styles.mapPlaceholder, { backgroundColor: colors.background }]}>
                <MapPin size={48} color={colors.primary} />
                <Text style={[styles.mapPlaceholderText, { color: colors.textSecondary }]}>
                  {gpsPoints.length} GPS points recorded
                </Text>
                {Platform.OS === 'web' ? (
                  <Text style={[styles.mapNote, { color: colors.textSecondary }]}>
                    Interactive maps are not available on web. Use mobile app for full map features.
                  </Text>
                ) : (
                  <>
                    <Text style={[styles.mapNote, { color: colors.textSecondary }]}>
                      Install react-native-maps for interactive map
                    </Text>
                    <Text style={[styles.mapNote, { color: colors.textSecondary }]}>
                      Tap zones below, then tap on map to mark locations
                    </Text>
                  </>
                )}
                
                {/* Zone Markers on Placeholder */}
                {zones.map((zone, index) => (
                  <View
                    key={index}
                    style={[
                      styles.zoneMarker,
                      {
                        backgroundColor: zone.type === 'start_line' ? colors.success :
                          zone.type === 'finish_line' ? colors.error :
                          zone.type === 'inner_clip' ? colors.warning :
                          zone.type === 'outer_clip' ? colors.primary :
                          zone.type === 'decel_zone' ? colors.secondary :
                          colors.textSecondary,
                      }
                    ]}
                  >
                    {getZoneIcon(zone.type)}
                    <Text style={styles.zoneMarkerText}>{getZoneLabel(zone.type)}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Zone Selection Instructions */}
        {gpsPoints.length > 0 && (
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>
              {selectedZoneType ? `Selecting: ${getZoneLabel(selectedZoneType)}` : 'Mark Zones on Map'}
            </Text>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              {selectedZoneType 
                ? `Tap on the map to mark the ${getZoneLabel(selectedZoneType).toLowerCase()} location.`
                : 'Select a zone type from the bottom bar, then tap on the map to mark its location. Start Line and Finish Line are required.'}
            </Text>
            {!selectedZoneType && (
              <Text style={[styles.infoText, { color: colors.warning || '#F59E0B', marginTop: 8, fontWeight: '600' }]}>
                ⚠️ Zone selection required: Tap on map
              </Text>
            )}
          </View>
        )}

        {/* Zone List */}
        {zones.length > 0 && (
          <View style={[styles.zonesList, { backgroundColor: colors.surface }]}>
            <View style={styles.zonesListHeader}>
              <Text style={[styles.zonesListTitle, { color: colors.text }]}>
                Marked Zones ({zones.length})
              </Text>
              <View style={styles.zonesListStats}>
                <Text style={[styles.zonesListStat, { color: colors.textSecondary }]}>
                  Start: {zones.some(z => z.type === 'start_line') ? '✓' : '✗'}
                </Text>
                <Text style={[styles.zonesListStat, { color: colors.textSecondary }]}>
                  Finish: {zones.some(z => z.type === 'finish_line') ? '✓' : '✗'}
                </Text>
              </View>
            </View>
            {zones.map((zone, index) => (
              <View key={`${zone.type}-${index}`} style={[styles.zoneItem, { backgroundColor: colors.background }]}>
                {getZoneIcon(zone.type)}
                <View style={styles.zoneItemInfo}>
                  <Text style={[styles.zoneItemText, { color: colors.text }]}>
                    {getZoneLabel(zone.type)}
                  </Text>
                  <Text style={[styles.zoneItemCoords, { color: colors.textSecondary }]}>
                    {zone.coordinates.latitude.toFixed(6)}, {zone.coordinates.longitude.toFixed(6)}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    log.info('Removing zone', { type: zone.type, index });
                    setZones(prev => prev.filter((_, i) => i !== index));
                  }}
                  style={styles.zoneItemDelete}
                >
                  <X size={20} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Zone Selection Bar */}
      {gpsPoints.length > 0 && (
        <View style={[styles.zoneBar, { backgroundColor: colors.surface, paddingBottom: insets.bottom }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.zoneBarContent}>
            {(['grid_box', 'start_line', 'finish_line', 'inner_clip', 'outer_clip', 'decel_zone'] as ZoneType[]).map((type) => {
              const isSelected = selectedZoneType === type;
              const hasZone = zones.some(z => z.type === type);
              return (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.zoneButton,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.background,
                      borderColor: isSelected ? colors.primary : (hasZone ? colors.success : colors.border),
                      borderWidth: isSelected || hasZone ? 2 : 1,
                    }
                  ]}
                  onPress={() => {
                    const newSelection = isSelected ? null : type;
                    setSelectedZoneType(newSelection);
                    log.info('Zone type selected', { type: newSelection, label: newSelection ? getZoneLabel(type) : 'none' });
                  }}
                >
                  {getZoneIcon(type)}
                  <Text style={[
                    styles.zoneButtonText,
                    { color: isSelected ? '#FFFFFF' : colors.text }
                  ]}>
                    {getZoneLabel(type)}
                  </Text>
                  {hasZone && !isSelected && (
                    <View style={[styles.zoneButtonBadge, { backgroundColor: colors.success }]}>
                      <Check size={12} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Recording Controls */}
      {isRecording && (
        <View style={[styles.recordingControls, { paddingBottom: insets.bottom }]}>
          <TouchableOpacity
            style={[styles.stopButton, { backgroundColor: colors.error }]}
            onPress={handleStopRecording}
          >
            <Square size={24} color="#FFFFFF" />
            <Text style={styles.stopButtonText}>Complete</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Save Button */}
      {!isRecording && gpsPoints.length > 0 && !savedLayoutId && (
        <View style={[styles.saveControls, { paddingBottom: insets.bottom }]}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowSaveModal(true)}
          >
            <Save size={24} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>Save Layout</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Done Button (after saving) */}
      {!isRecording && gpsPoints.length > 0 && savedLayoutId && (
        <View style={[styles.saveControls, { paddingBottom: insets.bottom }]}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.secondary }]}
            onPress={() => router.back()}
          >
            <Check size={24} color={colors.text} />
            <Text style={[styles.saveButtonText, { color: colors.text }]}>Done</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Complete Prompt Modal */}
      <Modal
        visible={showCompletePrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCompletePrompt(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Sight Lap Complete</Text>
            <Text style={[styles.modalText, { color: colors.textSecondary }]}>
              {gpsPoints.length} GPS points recorded. Now mark the required zones on the map.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.primary }]}
              onPress={handleComplete}
            >
              <Text style={styles.modalButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Save Layout Modal */}
      <Modal
        visible={showSaveModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSaveModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Save Layout</Text>
            <Text style={[styles.modalText, { color: colors.textSecondary }]}>
              Enter a name for this layout. It will be synced to your current event.
            </Text>
            <TextInput
              style={[
                styles.nameInput, 
                { 
                  backgroundColor: colors.background, 
                  color: colors.text, 
                  borderColor: layoutName.trim().length > 0 ? colors.primary : (saveError ? colors.error : colors.border),
                  borderWidth: layoutName.trim().length > 0 || saveError ? 2 : 1,
                }
              ]}
              placeholder="Layout Name (Required)"
              placeholderTextColor={colors.textSecondary}
              value={layoutName}
              onChangeText={(text) => {
                setLayoutName(text);
                setSaveError(null);
              }}
              autoFocus
              maxLength={50}
            />
            {layoutName.trim().length === 0 && (
              <Text style={[styles.errorText, { color: colors.error }]}>
                Layout name is required
              </Text>
            )}
            {saveError && (
              <Text style={[styles.errorText, { color: colors.error }]}>
                {saveError}
              </Text>
            )}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.background }]}
                onPress={() => setShowSaveModal(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton, 
                  { 
                    backgroundColor: colors.primary,
                    opacity: (layoutName.trim().length > 0 && !isSaving) ? 1 : 0.5
                  }
                ]}
                onPress={handleSave}
                disabled={layoutName.trim().length === 0 || isSaving}
              >
                {isSaving ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.modalButtonText}>Saving...</Text>
                  </>
                ) : (
                  <Text style={styles.modalButtonText}>Save</Text>
                )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  calibrationCard: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  calibrationTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  calibrateButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  calibrateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  instructionCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  instructionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  mapContainer: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mapTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  likeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  map: {
    width: '100%',
    height: 300,
    borderRadius: 12,
  },
  mapPlaceholder: {
    height: 300,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  mapPlaceholderText: {
    fontSize: 14,
    marginTop: 12,
  },
  mapNote: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  zoneMarker: {
    position: 'absolute',
    padding: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  zoneMarkerText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  infoCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
  },
  zonesList: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  zonesListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  zonesListTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  zonesListStats: {
    flexDirection: 'row',
    gap: 12,
  },
  zonesListStat: {
    fontSize: 12,
    fontWeight: '600',
  },
  zoneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  zoneItemInfo: {
    flex: 1,
  },
  zoneItemText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  zoneItemDelete: {
    padding: 4,
  },
  zoneItemCoords: {
    fontSize: 10,
    marginRight: 8,
  },
  zoneBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  zoneBarContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  zoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  zoneButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  zoneButtonBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  recordingControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    borderRadius: 12,
  },
  stopButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  saveControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    borderRadius: 12,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalText: {
    fontSize: 14,
    marginBottom: 20,
  },
  nameInput: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 8,
  },
});

