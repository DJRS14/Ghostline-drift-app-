import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Share,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  X,
  Play,
  Pause,
  Share2,
  MapPin,
  Gauge,
  TrendingUp,
  Clock,
  Zap,
  Navigation,
  CheckSquare,
  Square as UncheckedSquare,
  Ghost,
  Video as VideoIcon,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadRun, loadAllRuns, StoredRun } from '@/services/runStorage';
import { getTeamSessionMembers, getTeamSession } from '@/services/api';
import { msToMph, radToDeg } from '@/utils/telemetry';
import { getResponsivePadding } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import { MapView, Marker, Polyline, PROVIDER_GOOGLE, isMapAvailable } from '@/utils/maps';
import { Platform } from 'react-native';

const log = createLogger('RunDetail');

export default function RunDetailScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { runId, ghostRuns: ghostRunsParam } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(16);

  const [run, setRun] = useState<StoredRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [showGhostOverlay, setShowGhostOverlay] = useState(false);
  const [showGhostSelectionModal, setShowGhostSelectionModal] = useState(false);
  const [availableRuns, setAvailableRuns] = useState<StoredRun[]>([]);
  const [selectedGhostRuns, setSelectedGhostRuns] = useState<string[]>([]);
  const [ghostRuns, setGhostRuns] = useState<StoredRun[]>([]);
  
  // GHOST overlay colors: Blue (current), Green, Yellow, Red, Purple, Pink
  const ghostColors = ['#3B82F6', '#10B981', '#FBBF24', '#EF4444', '#8B5CF6', '#EC4899'];
  const [teamTandemRuns, setTeamTandemRuns] = useState<StoredRun[]>([]);
  const [teamMemberNames, setTeamMemberNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (runId && typeof runId === 'string') {
      loadRunData(runId);
      loadAvailableRuns(runId);
      
      // Load ghost runs from URL params if provided
      if (ghostRunsParam && typeof ghostRunsParam === 'string') {
        const ghostRunIds = ghostRunsParam.split(',').filter(id => id && id !== runId);
        if (ghostRunIds.length > 0) {
          setSelectedGhostRuns(ghostRunIds);
          setShowGhostOverlay(true);
        }
      }
    }
  }, [runId, ghostRunsParam]);

  // Load team tandem runs if this is a team tandem run
  useEffect(() => {
    const sessionId = (run?.metadata as any)?.teamSessionId;
    if (run && (run.metadata?.teamTandem || sessionId) && sessionId) {
      loadTeamTandemRuns(sessionId as string, run.id);
    }
  }, [run]);

  // Load ghost runs when selection changes
  useEffect(() => {
    if (selectedGhostRuns.length > 0) {
      loadGhostRuns();
    } else {
      setGhostRuns([]);
      // If no ghost runs selected, turn off overlay
      if (showGhostOverlay) {
        setShowGhostOverlay(false);
      }
    }
  }, [selectedGhostRuns]);

  // Auto-playback simulation
  useEffect(() => {
    if (isPlaying && run) {
      const interval = setInterval(() => {
        setPlaybackPosition(prev => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 100;
          }
          return prev + 0.5; // Increment by 0.5% per interval
        });
      }, 100); // Update every 100ms
      return () => clearInterval(interval);
    }
  }, [isPlaying, run]);

  const [error, setError] = useState<string | null>(null);

  const loadTeamTandemRuns = async (sessionId: string, currentRunId: string) => {
    try {
      log.info('Loading team tandem runs', { sessionId, currentRunId });
      const members = await getTeamSessionMembers(sessionId);
      const teamRuns: StoredRun[] = [];
      const names: Record<string, string> = {};

      // Load member names and runs
      for (const member of members) {
        // Try to get member name - check if member object has username or name field
        let memberName = `Team Member ${teamRuns.length + 1}`;
        if ((member as any).username) {
          memberName = (member as any).username;
        } else if ((member as any).name) {
          memberName = (member as any).name;
        } else if (member.user_id) {
          // Fallback to shortened user_id
          memberName = member.user_id.substring(0, 8);
        }
        
        // Load member run if available
        if (member.run_id && member.run_id !== currentRunId) {
          try {
            const memberRun = await loadRun(member.run_id);
            if (memberRun) {
              teamRuns.push(memberRun);
              // Store name for this run
              names[memberRun.id] = memberName;
            }
        } catch (err: unknown) {
          log.warn('Failed to load team member run', { runId: member.run_id, error: err instanceof Error ? err : new Error(String(err)) });
        }
        }
      }

      setTeamTandemRuns(teamRuns);
      setTeamMemberNames(names);
      log.info('Team tandem runs loaded', { count: teamRuns.length, names: Object.keys(names).length });
    } catch (error: any) {
      log.error('Failed to load team tandem runs', error);
    }
  };

  const loadRunData = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);
      log.info('Loading run data', { runId: id });
      const loadedRun = await loadRun(id);
      if (loadedRun) {
        setRun(loadedRun);
        log.info('Run loaded successfully', { runId: id });
      } else {
        log.warn('Run not found', { runId: id });
        setError('Run not found');
        Alert.alert('Run Not Found', 'This run could not be loaded.');
        router.back();
      }
    } catch (error: any) {
      log.error('Failed to load run', error);
      setError(error?.message || 'Failed to load run details');
      Alert.alert('Error', error?.message || 'Failed to load run details.');
      router.back();
    } finally {
      setIsLoading(false);
    }
  };

  const loadAvailableRuns = async (currentRunId: string) => {
    try {
      log.info('Loading available runs for ghost overlay', { currentRunId });
      const allRuns = await loadAllRuns();
      // Filter out current run and runs without GPS data
      const available = allRuns.filter(r => 
        r.id !== currentRunId && 
        r.samples.some(s => s.latitude && s.longitude)
      );
      setAvailableRuns(available);
      log.info('Available runs loaded', { count: available.length });
    } catch (error: any) {
      log.error('Failed to load available runs', error);
      setAvailableRuns([]);
    }
  };

  const loadGhostRuns = async () => {
    try {
      log.info('Loading ghost runs', { count: selectedGhostRuns.length, runIds: selectedGhostRuns });
      const loadedGhostRuns: StoredRun[] = [];
      for (const ghostRunId of selectedGhostRuns) {
        try {
          const ghostRun = await loadRun(ghostRunId);
          if (ghostRun) {
            const gpsPoints = ghostRun.samples.filter(s => s.latitude && s.longitude);
            if (gpsPoints.length >= 2) {
              loadedGhostRuns.push(ghostRun);
              log.info('Ghost run loaded successfully', { runId: ghostRunId, gpsPoints: gpsPoints.length });
            } else {
              log.warn('Ghost run has insufficient GPS points', { runId: ghostRunId, gpsPoints: gpsPoints.length });
            }
          }
        } catch (err: any) {
          log.warn('Failed to load ghost run', { ghostRunId, error: err });
          // Continue loading other ghost runs
        }
      }
      setGhostRuns(loadedGhostRuns);
      log.info('Ghost runs loaded', { loaded: loadedGhostRuns.length, requested: selectedGhostRuns.length });
      
      // If no valid ghost runs were loaded, show alert
      if (loadedGhostRuns.length === 0 && selectedGhostRuns.length > 0) {
        Alert.alert(
          'No Valid Ghost Runs',
          'The selected runs do not have sufficient GPS data for overlay. Please select different runs.'
        );
        setSelectedGhostRuns([]);
      }
    } catch (error: unknown) {
      log.error('Failed to load ghost runs', error instanceof Error ? error : new Error(String(error)));
      Alert.alert('Error', 'Failed to load ghost runs. Please try again.');
    }
  };

  const handleGhostRunToggle = (runId: string) => {
    setSelectedGhostRuns(prev => {
      if (prev.includes(runId)) {
        // Deselect
        return prev.filter(id => id !== runId);
      } else if (prev.length >= 3) {
        // Limit reached
        Alert.alert('Limit Reached', 'You can select up to 3 runs for GHOST overlay.');
        return prev;
      } else {
        // Select
        return [...prev, runId];
      }
    });
  };

  const handleExport = async () => {
    if (!run) return;

    try {
      const message = `Check out my drift run!\n` +
        `Mode: ${run.mode}\n` +
        (run.soloScore ? `Score: ${run.soloScore.totalScore.toLocaleString()} pts\n` : '') +
        (run.onlineScore ? `Score: ${run.onlineScore.overall}/100\n` : '') +
        `Duration: ${Math.floor(run.duration / 60)}:${Math.floor(run.duration % 60).toString().padStart(2, '0')}\n` +
        `Date: ${new Date(run.timestamp).toLocaleDateString()}`;

      await Share.share({
        message,
        ...(run.videoUri && { url: run.videoUri }),
      });
    } catch (error: any) {
      console.error('Share error:', error);
    }
  };

  if (isLoading || !run) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text }}>Loading run details...</Text>
      </View>
    );
  }

  const gpsPoints = run.samples.filter(s => s.latitude && s.longitude);
  const maxSpeed = Math.max(...run.samples.map(s => msToMph(s.speed)));
  const maxAngle = Math.max(...run.samples.map(s => radToDeg(Math.abs(s.driftAngle))));
  const avgSpeed = run.samples.length > 0
    ? run.samples.reduce((sum, s) => sum + msToMph(s.speed), 0) / run.samples.length
    : 0;

  // Calculate map region to fit all GPS points
  const calculateMapRegion = () => {
    const allPoints = [
      ...gpsPoints.map(p => ({ latitude: p.latitude!, longitude: p.longitude! })),
      ...(showGhostOverlay && !run?.metadata?.teamTandem ? ghostRuns.flatMap(gr => 
        gr.samples.filter(s => s.latitude && s.longitude).map(s => ({ latitude: s.latitude!, longitude: s.longitude! }))
      ) : []),
      ...(run?.metadata?.teamTandem ? teamTandemRuns.flatMap(tr => 
        tr.samples.filter(s => s.latitude && s.longitude).map(s => ({ latitude: s.latitude!, longitude: s.longitude! }))
      ) : []),
    ];
    
    if (allPoints.length === 0) return null;
    
    const lats = allPoints.map(p => p.latitude);
    const lngs = allPoints.map(p => p.longitude);
    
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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Run Details</Text>
        <TouchableOpacity onPress={handleExport}>
          <Share2 size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* GHOST Overlay Toggle */}
        <View style={[styles.ghostOverlayToggle, { backgroundColor: colors.surface }]}>
          <TouchableOpacity
            style={[styles.ghostToggleButton, { backgroundColor: showGhostOverlay ? colors.primary : colors.background }]}
            onPress={() => {
              if (!showGhostOverlay && selectedGhostRuns.length === 0) {
                setShowGhostSelectionModal(true);
              } else {
                setShowGhostOverlay(!showGhostOverlay);
              }
            }}
          >
            <Ghost size={20} color={showGhostOverlay ? '#FFFFFF' : colors.text} />
            <Text style={[styles.ghostToggleText, { color: showGhostOverlay ? '#FFFFFF' : colors.text }]}>
              GHOST Overlay
            </Text>
            {showGhostOverlay && selectedGhostRuns.length > 0 && (
              <View style={[styles.ghostBadge, { backgroundColor: '#FFFFFF' }]}>
                <Text style={[styles.ghostBadgeText, { color: colors.primary }]}>
                  {selectedGhostRuns.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          {showGhostOverlay && selectedGhostRuns.length > 0 && (
            <TouchableOpacity
              style={[styles.editGhostButton, { backgroundColor: colors.secondary }]}
              onPress={() => setShowGhostSelectionModal(true)}
            >
              <Text style={[styles.editGhostText, { color: colors.text }]}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Video Unavailable Message */}
        {!run.videoUri && (
          <View style={[styles.videoUnavailableBanner, { backgroundColor: colors.warning || colors.secondary, marginHorizontal: padding, marginBottom: 16 }]}>
            <VideoIcon size={20} color="#FFFFFF" />
            <Text style={[styles.videoUnavailableText, { color: '#FFFFFF' }]}>
              Video recording was not available for this run. Telemetry data is available below.
            </Text>
          </View>
        )}

        {/* GPS Track Map */}
        <View style={[styles.gpsMapContainer, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>GPS Track Map</Text>
          {isMapAvailable() && gpsPoints.length > 0 ? (
            <View style={styles.mapWrapper}>
              <MapView
                style={styles.gpsMap}
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                initialRegion={calculateMapRegion() || undefined}
                region={calculateMapRegion() || undefined}
                mapType="standard"
                showsUserLocation={false}
                showsMyLocationButton={false}
                toolbarEnabled={false}
              >
                {/* Current Run Track (Blue) */}
                {gpsPoints.length > 1 && Polyline && (
                  <Polyline
                    coordinates={gpsPoints.map(p => ({
                      latitude: p.latitude!,
                      longitude: p.longitude!,
                    }))}
                    strokeColor={ghostColors[0]}
                    strokeWidth={4}
                  />
                )}

                {/* Team Tandem Runs (if this is a team tandem run) */}
                {run?.metadata?.teamTandem && teamTandemRuns.map((teamRun, index) => {
                  const teamGpsPoints = teamRun.samples.filter(s => s.latitude && s.longitude);
                  if (teamGpsPoints.length < 2) return null;
                  const color = ghostColors[(index % (ghostColors.length - 1)) + 1];
                  return Polyline ? (
                    <Polyline
                      key={teamRun.id}
                      coordinates={teamGpsPoints.map(p => ({
                        latitude: p.latitude!,
                        longitude: p.longitude!,
                      }))}
                      strokeColor={color}
                      strokeWidth={3}
                    />
                  ) : null;
                })}

                {/* Ghost Run Tracks (for battle/tandem with GHOST overlay) */}
                {showGhostOverlay && (run.mode === 'battle' || run.mode === 'tandem') && ghostRuns.map((ghostRun, index) => {
                  const ghostGpsPoints = ghostRun.samples.filter(s => s.latitude && s.longitude);
                  if (ghostGpsPoints.length < 2) {
                    log.warn('Ghost run has insufficient GPS points', { runId: ghostRun.id, count: ghostGpsPoints.length });
                    return null;
                  }
                  // Use colors: Green (index 0), Yellow (index 1), Red (index 2)
                  const colorIndex = index + 2; // Skip blue (current) and opponent color
                  const color = ghostColors[colorIndex] || ghostColors[(colorIndex % (ghostColors.length - 1)) + 1];
                  return Polyline ? (
                    <Polyline
                      key={ghostRun.id}
                      coordinates={ghostGpsPoints.map(p => ({
                        latitude: p.latitude!,
                        longitude: p.longitude!,
                      }))}
                      strokeColor={color}
                      strokeWidth={3}
                    />
                  ) : null;
                })}

                {/* Ghost Run Tracks (for solo runs) */}
                {showGhostOverlay && run.mode === 'solo' && !run?.metadata?.teamTandem && ghostRuns.map((ghostRun, index) => {
                  const ghostGpsPoints = ghostRun.samples.filter(s => s.latitude && s.longitude);
                  if (ghostGpsPoints.length < 2) {
                    log.warn('Ghost run has insufficient GPS points', { runId: ghostRun.id, count: ghostGpsPoints.length });
                    return null;
                  }
                  // Use colors: Green (index 0), Yellow (index 1), Red (index 2)
                  const colorIndex = index + 1; // Skip blue (index 0) which is for current run
                  const color = ghostColors[colorIndex] || ghostColors[(colorIndex % (ghostColors.length - 1)) + 1];
                  return Polyline ? (
                    <Polyline
                      key={ghostRun.id}
                      coordinates={ghostGpsPoints.map(p => ({
                        latitude: p.latitude!,
                        longitude: p.longitude!,
                      }))}
                      strokeColor={color}
                      strokeWidth={3}
                    />
                  ) : null;
                })}
              </MapView>
              
              {/* Track Legend */}
              <View style={[styles.trackLegendContainer, { backgroundColor: colors.background + 'E6' }]}>
                <View style={[styles.trackLegendItem, { borderColor: ghostColors[0] }]}>
                  <View style={[styles.trackColorDot, { backgroundColor: ghostColors[0] }]} />
                  <Text style={[styles.trackLegendText, { color: colors.text }]}>Your Run</Text>
                </View>
                {run?.metadata?.teamTandem && teamTandemRuns.map((teamRun, index) => {
                  const teamGpsPoints = teamRun.samples.filter(s => s.latitude && s.longitude);
                  if (teamGpsPoints.length === 0) return null;
                  const color = ghostColors[(index % (ghostColors.length - 1)) + 1];
                  const memberName = teamMemberNames[teamRun.id] || `Team Member ${index + 1}`;
                  return (
                    <View key={teamRun.id} style={[styles.trackLegendItem, { borderColor: color }]}>
                      <View style={[styles.trackColorDot, { backgroundColor: color }]} />
                      <Text style={[styles.trackLegendText, { color: colors.text }]}>
                        {memberName}
                      </Text>
                    </View>
                  );
                })}
                {/* Ghost runs for battle/tandem */}
                {showGhostOverlay && (run.mode === 'battle' || run.mode === 'tandem') && ghostRuns.map((ghostRun, index) => {
                  const ghostGpsPoints = ghostRun.samples.filter(s => s.latitude && s.longitude);
                  if (ghostGpsPoints.length === 0) return null;
                  const colorIndex = index + 2; // Skip blue (current) and opponent
                  const color = ghostColors[colorIndex] || ghostColors[(colorIndex % (ghostColors.length - 1)) + 1];
                  const runDate = new Date(ghostRun.timestamp).toLocaleDateString();
                  return (
                    <View key={ghostRun.id} style={[styles.trackLegendItem, { borderColor: color }]}>
                      <View style={[styles.trackColorDot, { backgroundColor: color }]} />
                      <Text style={[styles.trackLegendText, { color: colors.text }]}>
                        Ghost {index + 1} ({runDate})
                      </Text>
                    </View>
                  );
                })}

                {/* Ghost runs for solo */}
                {showGhostOverlay && run.mode === 'solo' && !run?.metadata?.teamTandem && ghostRuns.map((ghostRun, index) => {
                  const ghostGpsPoints = ghostRun.samples.filter(s => s.latitude && s.longitude);
                  if (ghostGpsPoints.length === 0) return null;
                  // Use colors: Green (index 0), Yellow (index 1), Red (index 2)
                  const colorIndex = index + 1; // Skip blue (index 0) which is for current run
                  const color = ghostColors[colorIndex] || ghostColors[(colorIndex % (ghostColors.length - 1)) + 1];
                  const runDate = new Date(ghostRun.timestamp).toLocaleDateString();
                  return (
                    <View key={ghostRun.id} style={[styles.trackLegendItem, { borderColor: color }]}>
                      <View style={[styles.trackColorDot, { backgroundColor: color }]} />
                      <Text style={[styles.trackLegendText, { color: colors.text }]}>
                        Ghost {index + 1} ({runDate})
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={[styles.gpsMapPlaceholder, { backgroundColor: colors.background }]}>
              <MapPin size={48} color={colors.primary} />
              <Text style={[styles.gpsMapText, { color: colors.textSecondary }]}>
                {gpsPoints.length} GPS points recorded
                {run?.metadata?.teamTandem && teamTandemRuns.length > 0 && ` + ${teamTandemRuns.length} team member run(s)`}
                {showGhostOverlay && !run?.metadata?.teamTandem && ghostRuns.length > 0 && ` + ${ghostRuns.length} ghost run(s)`}
              </Text>
              {gpsPoints.length > 0 && (
                <Text style={[styles.gpsMapCoords, { color: colors.textSecondary }]}>
                  Start: {gpsPoints[0].latitude?.toFixed(6)}, {gpsPoints[0].longitude?.toFixed(6)}
                </Text>
              )}
              {!isMapAvailable() && (
                <Text style={[styles.gpsMapNote, { color: colors.textSecondary }]}>
                  Install react-native-maps for interactive map display
                </Text>
              )}
            </View>
          )}

          {/* Playback Controls */}
          <View style={[styles.playbackControls, { backgroundColor: colors.background }]}>
            <TouchableOpacity
              style={[styles.playPauseButton, { backgroundColor: colors.primary }]}
              onPress={() => setIsPlaying(!isPlaying)}
            >
              {isPlaying ? (
                <Pause size={24} color="#FFFFFF" />
              ) : (
                <Play size={24} color="#FFFFFF" />
              )}
            </TouchableOpacity>
            <View style={styles.sliderContainer}>
              <View style={[styles.sliderTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.sliderFill,
                    { backgroundColor: colors.primary, width: `${(playbackPosition / 100) * 100}%` },
                  ]}
                />
              </View>
              <Text style={[styles.sliderTime, { color: colors.textSecondary }]}>
                {Math.floor((playbackPosition / 100) * run.duration / 60)}:
                {Math.floor((playbackPosition / 100) * run.duration % 60).toString().padStart(2, '0')}
                {' / '}
                {Math.floor(run.duration / 60)}:{Math.floor(run.duration % 60).toString().padStart(2, '0')}
              </Text>
            </View>
          </View>
        </View>

        {/* IMU Data Grid (2x3) - Current Run */}
        <View style={styles.imuGrid}>
          <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColors[0] }]}>
            <Gauge size={24} color={ghostColors[0]} />
            <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Speed (Your Run)</Text>
            <Text style={[styles.imuValue, { color: colors.text }]}>
              {run.samples.length > 0 && playbackPosition < run.samples.length
                ? `${msToMph(run.samples[Math.floor((playbackPosition / 100) * run.samples.length)].speed).toFixed(0)}`
                : maxSpeed.toFixed(0)} mph
            </Text>
          </View>

          <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColors[0] }]}>
            <Navigation size={24} color={ghostColors[0]} />
            <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Angle (Your Run)</Text>
            <Text style={[styles.imuValue, { color: colors.text }]}>
              {run.samples.length > 0 && playbackPosition < run.samples.length
                ? `${radToDeg(Math.abs(run.samples[Math.floor((playbackPosition / 100) * run.samples.length)].driftAngle)).toFixed(0)}`
                : maxAngle.toFixed(0)}°
            </Text>
          </View>

          <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColors[0] }]}>
            <Zap size={24} color={ghostColors[0]} />
            <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>G-Force (Your Run)</Text>
            <Text style={[styles.imuValue, { color: colors.text }]}>
              {run.samples.length > 0 && playbackPosition < run.samples.length
                ? `${Math.abs(run.samples[Math.floor((playbackPosition / 100) * run.samples.length)].latG / 9.81).toFixed(1)}`
                : '0.0'}G
            </Text>
          </View>

          <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColors[0] }]}>
            <TrendingUp size={24} color={ghostColors[0]} />
            <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Avg Speed</Text>
            <Text style={[styles.imuValue, { color: colors.text }]}>
              {avgSpeed.toFixed(0)} mph
            </Text>
          </View>

          <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColors[0] }]}>
            <Clock size={24} color={ghostColors[0]} />
            <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Duration</Text>
            <Text style={[styles.imuValue, { color: colors.text }]}>
              {Math.floor(run.duration / 60)}:{Math.floor(run.duration % 60).toString().padStart(2, '0')}
            </Text>
          </View>

          <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColors[0] }]}>
            <MapPin size={24} color={ghostColors[0]} />
            <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>GPS Points</Text>
            <Text style={[styles.imuValue, { color: colors.text }]}>
              {gpsPoints.length}
            </Text>
          </View>
        </View>

        {/* Team Tandem IMU Data */}
        {run?.metadata?.teamTandem && teamTandemRuns.map((teamRun, index) => {
          const colorIndex = index + 1; // Skip blue (index 0) which is for current run
          const teamColor = ghostColors[colorIndex] || ghostColors[(colorIndex % (ghostColors.length - 1)) + 1];
          const teamGpsPoints = teamRun.samples.filter(s => s.latitude && s.longitude);
          const teamMaxSpeed = Math.max(...teamRun.samples.map(s => msToMph(s.speed)));
          const teamMaxAngle = Math.max(...teamRun.samples.map(s => radToDeg(Math.abs(s.driftAngle))));
          const teamMaxGForce = Math.max(...teamRun.samples.map(s => Math.abs(s.latG / 9.81)));
          const teamAvgSpeed = teamRun.samples.length > 0
            ? teamRun.samples.reduce((sum, s) => sum + msToMph(s.speed), 0) / teamRun.samples.length
            : 0;
          
          // Calculate position in team run based on playback position (sync with current run)
          const teamPosition = Math.min(
            Math.floor((playbackPosition / 100) * teamRun.samples.length),
            teamRun.samples.length - 1
          );
          const currentSample = teamRun.samples[teamPosition] || teamRun.samples[teamRun.samples.length - 1];
          const memberName = teamMemberNames[teamRun.id] || `Team Member ${index + 1}`;
          
          return (
            <View key={teamRun.id} style={styles.ghostImuSection}>
              <Text style={[styles.ghostSectionTitle, { color: teamColor }]}>
                {memberName} ({new Date(teamRun.timestamp).toLocaleDateString()})
              </Text>
              <View style={styles.imuGrid}>
                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: teamColor }]}>
                  <Gauge size={24} color={teamColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Speed</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {currentSample ? `${msToMph(currentSample.speed).toFixed(0)}` : teamMaxSpeed.toFixed(0)} mph
                  </Text>
                </View>

                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: teamColor }]}>
                  <Navigation size={24} color={teamColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Angle</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {currentSample ? `${radToDeg(Math.abs(currentSample.driftAngle)).toFixed(0)}` : teamMaxAngle.toFixed(0)}°
                  </Text>
                </View>

                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: teamColor }]}>
                  <Zap size={24} color={teamColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>G-Force</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {currentSample ? `${Math.abs(currentSample.latG / 9.81).toFixed(1)}` : teamMaxGForce.toFixed(1)}G
                  </Text>
                </View>

                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: teamColor }]}>
                  <TrendingUp size={24} color={teamColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Avg Speed</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {teamAvgSpeed.toFixed(0)} mph
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

        {/* GHOST Overlay IMU Data */}
        {showGhostOverlay && !run?.metadata?.teamTandem && ghostRuns.map((ghostRun, index) => {
          // Use colors: Green (index 0), Yellow (index 1), Red (index 2)
          const colorIndex = index + 1; // Skip blue (index 0) which is for current run
          const ghostColor = ghostColors[colorIndex] || ghostColors[(colorIndex % (ghostColors.length - 1)) + 1];
          const ghostGpsPoints = ghostRun.samples.filter(s => s.latitude && s.longitude);
          const ghostMaxSpeed = Math.max(...ghostRun.samples.map(s => msToMph(s.speed)));
          const ghostMaxAngle = Math.max(...ghostRun.samples.map(s => radToDeg(Math.abs(s.driftAngle))));
          const ghostMaxGForce = Math.max(...ghostRun.samples.map(s => Math.abs(s.latG / 9.81)));
          const ghostAvgSpeed = ghostRun.samples.length > 0
            ? ghostRun.samples.reduce((sum, s) => sum + msToMph(s.speed), 0) / ghostRun.samples.length
            : 0;
          
          // Calculate position in ghost run based on playback position (sync with current run)
          const ghostPosition = Math.min(
            Math.floor((playbackPosition / 100) * ghostRun.samples.length),
            ghostRun.samples.length - 1
          );
          const currentSample = ghostRun.samples[ghostPosition] || ghostRun.samples[ghostRun.samples.length - 1];
          
          return (
            <View key={ghostRun.id} style={styles.ghostImuSection}>
              <Text style={[styles.ghostSectionTitle, { color: ghostColor }]}>
                Ghost Run {index + 1} ({new Date(ghostRun.timestamp).toLocaleDateString()})
              </Text>
              <View style={styles.imuGrid}>
                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColor }]}>
                  <Gauge size={24} color={ghostColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Speed</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {currentSample ? `${msToMph(currentSample.speed).toFixed(0)}` : ghostMaxSpeed.toFixed(0)} mph
                  </Text>
                </View>

                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColor }]}>
                  <Navigation size={24} color={ghostColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Angle</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {currentSample ? `${radToDeg(Math.abs(currentSample.driftAngle)).toFixed(0)}` : ghostMaxAngle.toFixed(0)}°
                  </Text>
                </View>

                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColor }]}>
                  <Zap size={24} color={ghostColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>G-Force</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {currentSample ? `${Math.abs(currentSample.latG / 9.81).toFixed(1)}` : ghostMaxGForce.toFixed(1)}G
                  </Text>
                </View>

                <View style={[styles.imuCard, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: ghostColor }]}>
                  <TrendingUp size={24} color={ghostColor} />
                  <Text style={[styles.imuLabel, { color: colors.textSecondary }]}>Avg Speed</Text>
                  <Text style={[styles.imuValue, { color: colors.text }]}>
                    {ghostAvgSpeed.toFixed(0)} mph
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

        {/* Battle/Tandem Specific: Your Run vs Opponent Run */}
        {(run.mode === 'battle' || run.mode === 'tandem') && run.metadata && (
          <View style={[styles.battleTandemSection, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {run.mode === 'battle' ? 'Battle' : 'Tandem'} Comparison
            </Text>
            <View style={styles.comparisonSelector}>
              <TouchableOpacity
                style={[styles.comparisonButton, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.comparisonButtonText}>Your Run</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.comparisonButton, { backgroundColor: colors.secondary }]}
                onPress={() => {
                  // TODO: Load opponent's run if available
                  Alert.alert('Opponent Run', 'Opponent run data will be loaded when available.');
                }}
              >
                <Text style={[styles.comparisonButtonText, { color: colors.text }]}>Opponent Run</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.comparisonButton, { backgroundColor: showGhostOverlay ? colors.primary : colors.background }]}
                onPress={() => {
                  if (!showGhostOverlay && selectedGhostRuns.length === 0) {
                    setShowGhostSelectionModal(true);
                  } else {
                    setShowGhostOverlay(!showGhostOverlay);
                  }
                }}
              >
                <Ghost size={16} color={showGhostOverlay ? '#FFFFFF' : colors.text} />
                <Text style={[styles.comparisonButtonText, { color: showGhostOverlay ? '#FFFFFF' : colors.text }]}>
                  GHOST Overlay
                </Text>
              </TouchableOpacity>
            </View>
            {run.metadata.battleOpponent && (
              <Text style={[styles.opponentName, { color: colors.textSecondary }]}>
                vs. {run.metadata.battleOpponent}
              </Text>
            )}
            {run.metadata.battleResult && (
              <View style={[
                styles.resultBadge,
                { 
                  backgroundColor: run.metadata.battleResult === 'win' 
                    ? colors.success + '20' 
                    : run.metadata.battleResult === 'loss'
                    ? colors.error + '20'
                    : colors.textSecondary + '20'
                }
              ]}>
                <Text style={[
                  styles.resultText,
                  { 
                    color: run.metadata.battleResult === 'win' 
                      ? colors.success 
                      : run.metadata.battleResult === 'loss'
                      ? colors.error
                      : colors.textSecondary
                  }
                ]}>
                  {run.metadata.battleResult === 'win' ? '🏆 WIN' : run.metadata.battleResult === 'loss' ? '❌ LOSS' : '🤝 TIE'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Run Info */}
        <View style={[styles.runInfo, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Run Information</Text>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Mode:</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{run.mode.toUpperCase()}</Text>
          </View>
          {run.soloScore && (
            <>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Total Score:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {run.soloScore.totalScore.toLocaleString()} pts
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Best Combo:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {run.soloScore.bestComboScore.toLocaleString()} pts
                </Text>
              </View>
            </>
          )}
          {run.onlineScore && (
            <>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Overall Score:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {run.onlineScore.overall}/100
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Angle Score:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {run.onlineScore.angleScore.toFixed(1)}
                </Text>
              </View>
            </>
          )}
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Date:</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {new Date(run.timestamp).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Export Button */}
        <TouchableOpacity
          style={[styles.exportButton, { backgroundColor: colors.primary }]}
          onPress={handleExport}
        >
          <Share2 size={24} color="#FFFFFF" />
          <Text style={styles.exportButtonText}>Export (Share)</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* GHOST Run Selection Modal */}
      <Modal
        visible={showGhostSelectionModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGhostSelectionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Select Runs for GHOST Overlay
              </Text>
              <TouchableOpacity onPress={() => setShowGhostSelectionModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Select up to 3 runs to overlay ({selectedGhostRuns.length}/3 selected)
            </Text>

            <ScrollView style={styles.ghostRunList} showsVerticalScrollIndicator={true}>
              {availableRuns.length === 0 ? (
                <View style={styles.emptyGhostList}>
                  <Ghost size={48} color={colors.textSecondary} />
                  <Text style={[styles.emptyGhostText, { color: colors.textSecondary }]}>
                    No other runs available for overlay
                  </Text>
                  <Text style={[styles.emptyGhostSubtext, { color: colors.textSecondary }]}>
                    Complete more runs with GPS data to use GHOST overlay
                  </Text>
                </View>
              ) : (
                availableRuns.map((availableRun) => {
                  const isSelected = selectedGhostRuns.includes(availableRun.id);
                  const availableRunGpsPoints = availableRun.samples.filter(s => s.latitude && s.longitude);
                  const isDisabled = !isSelected && selectedGhostRuns.length >= 3;
                  
                  return (
                    <TouchableOpacity
                      key={availableRun.id}
                      style={[
                        styles.ghostRunItem,
                        { 
                          backgroundColor: isSelected ? colors.primary + '20' : colors.background,
                          borderColor: isSelected ? colors.primary : colors.border,
                          borderWidth: isSelected ? 2 : 1,
                          opacity: isDisabled ? 0.5 : 1,
                        },
                      ]}
                      onPress={() => {
                        if (!isDisabled) {
                          handleGhostRunToggle(availableRun.id);
                        } else {
                          Alert.alert('Limit Reached', 'You can select up to 3 runs for GHOST overlay.');
                        }
                      }}
                      disabled={isDisabled}
                    >
                      <View style={styles.ghostRunInfo}>
                        <Text style={[styles.ghostRunMode, { color: isSelected ? colors.primary : colors.text }]}>
                          {availableRun.mode.toUpperCase()}
                        </Text>
                        <Text style={[styles.ghostRunDate, { color: colors.textSecondary }]}>
                          {new Date(availableRun.timestamp).toLocaleDateString()} {new Date(availableRun.timestamp).toLocaleTimeString()}
                        </Text>
                        <Text style={[styles.ghostRunStats, { color: colors.textSecondary }]}>
                          {availableRunGpsPoints.length} GPS points • {Math.floor(availableRun.duration / 60)}:{Math.floor(availableRun.duration % 60).toString().padStart(2, '0')}
                        </Text>
                        {availableRun.soloScore && (
                          <Text style={[styles.ghostRunScore, { color: colors.primary }]}>
                            {availableRun.soloScore.totalScore.toLocaleString()} pts
                          </Text>
                        )}
                      </View>
                      {isSelected ? (
                        <CheckSquare size={24} color={colors.primary} fill={colors.primary} />
                      ) : (
                        <UncheckedSquare 
                          size={24} 
                          color={isDisabled ? colors.textSecondary : colors.border} 
                        />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.ghostModalActions}>
              <TouchableOpacity
                style={[styles.ghostActionButton, { backgroundColor: colors.secondary }]}
                onPress={() => {
                  setSelectedGhostRuns([]);
                  setShowGhostOverlay(false);
                }}
              >
                <Text style={[styles.ghostActionText, { color: colors.text }]}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.ghostActionButton, 
                  { 
                    backgroundColor: selectedGhostRuns.length > 0 ? colors.primary : colors.secondary,
                    opacity: selectedGhostRuns.length > 0 ? 1 : 0.5,
                  }
                ]}
                onPress={() => {
                  if (selectedGhostRuns.length > 0) {
                    setShowGhostOverlay(true);
                    setShowGhostSelectionModal(false);
                    log.info('GHOST overlay activated', { count: selectedGhostRuns.length });
                  } else {
                    Alert.alert('No Runs Selected', 'Please select at least one run to overlay.');
                  }
                }}
                disabled={selectedGhostRuns.length === 0}
              >
                <Text style={styles.ghostActionText}>
                  Apply {selectedGhostRuns.length > 0 ? `(${selectedGhostRuns.length})` : ''}
                </Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  gpsMapContainer: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  mapWrapper: {
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
  },
  gpsMap: {
    width: '100%',
    height: '100%',
  },
  trackLegendContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gpsMapPlaceholder: {
    height: 200,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  gpsMapText: {
    fontSize: 14,
    marginTop: 8,
  },
  gpsMapCoords: {
    fontSize: 12,
    marginTop: 4,
  },
  gpsMapNote: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  videoUnavailableBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  videoUnavailableText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  playbackControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
  },
  playPauseButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sliderContainer: {
    flex: 1,
  },
  sliderTrack: {
    height: 4,
    borderRadius: 2,
    marginBottom: 4,
  },
  sliderFill: {
    height: '100%',
    borderRadius: 2,
  },
  sliderTime: {
    fontSize: 12,
    textAlign: 'center',
  },
  imuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  imuCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  imuLabel: {
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  imuValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  runInfo: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  ghostOverlayToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  ghostToggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    position: 'relative',
  },
  ghostToggleText: {
    fontSize: 16,
    fontWeight: '600',
  },
  ghostBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  ghostBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  editGhostButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  editGhostText: {
    fontSize: 14,
    fontWeight: '600',
  },
  trackLegend: {
    marginBottom: 8,
  },
  trackLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 2,
    marginBottom: 4,
  },
  trackColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  trackLegendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  ghostImuSection: {
    marginBottom: 16,
  },
  ghostSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  ghostRunList: {
    maxHeight: 400,
  },
  emptyGhostList: {
    padding: 40,
    alignItems: 'center',
  },
  emptyGhostText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '600',
  },
  emptyGhostSubtext: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  ghostRunItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
  },
  ghostRunInfo: {
    flex: 1,
  },
  ghostRunMode: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  ghostRunDate: {
    fontSize: 12,
    marginBottom: 4,
  },
  ghostRunStats: {
    fontSize: 12,
    marginBottom: 4,
  },
  ghostRunScore: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  ghostModalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  ghostActionButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  ghostActionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  battleTandemSection: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  comparisonSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  comparisonButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 12,
  },
  comparisonButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  opponentName: {
    fontSize: 14,
    marginBottom: 8,
  },
  resultBadge: {
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  resultText: {
    fontSize: 16,
    fontWeight: '700',
  },
});

