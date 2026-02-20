import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  useWindowDimensions,
  TextInput,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { 
  Trophy, 
  Users, 
  Swords, 
  Settings,
  Play,
  Square,
  Gauge,
  X,
  Search,
  MapPin,
  Share2,
  ChevronDown,
  Heart,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTelemetryRecording, ScoringMode } from '@/hooks/useTelemetryRecording';
import { getCardWidth, getResponsivePadding } from '@/utils/responsive';
import { msToMph, radToDeg } from '@/utils/telemetry';
import { saveRun } from '@/services/runStorage';
import { submitToLeaderboard, submitBattleRun, getBattle, submitTandemRun, getTandemChallenge, submitTeamRun, getTeamSession, getTeamSessionMembers, TeamMember } from '@/services/api';
import { Layout, searchLayouts, getLayoutsForEvent, saveLayoutLocal } from '@/services/layoutStorage';
import { getResponsiveFontSize } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import { useLocalSearchParams } from 'expo-router';

const log = createLogger('Scoring');

// Width will be obtained from useWindowDimensions hook in component

type Mode = 'solo' | 'battle' | 'tandem' | 'team_tandem' | null;

export default function ScoringScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ battleId?: string; tandemId?: string; position?: 'lead' | 'chase'; teamSessionId?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(24);
  const statBoxWidth = useMemo(() => getCardWidth(padding, 12, width), [padding, width]);

  const [showModeModal, setShowModeModal] = useState(true);
  const [selectedMode, setSelectedMode] = useState<Mode>(null);
  const [recordingMode, setRecordingMode] = useState<'auto' | 'manual'>('manual');
  const [selectedLayout, setSelectedLayout] = useState<Layout | null>(null);
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [layoutSearchQuery, setLayoutSearchQuery] = useState('');
  const [availableLayouts, setAvailableLayouts] = useState<Layout[]>([]);
  const [isLoadingLayouts, setIsLoadingLayouts] = useState(false);
  const [showPostRecordingMenu, setShowPostRecordingMenu] = useState(false);
  const currentBattleId = params?.battleId;
  const currentTandemId = params?.tandemId;
  const currentTandemPosition = params?.position as 'lead' | 'chase' | undefined;
  const currentTeamSessionId = params?.teamSessionId;

  const scoringMode: ScoringMode = selectedMode === 'solo' ? 'solo' 
    : selectedMode === 'battle' ? 'battle'
    : selectedMode === 'tandem' ? 'tandem'
    : selectedMode === 'team_tandem' ? 'tandem' // Team tandem uses tandem scoring
    : 'online';

  const {
    isCalibrated,
    isRecording,
    runState,
    currentTelemetry,
    currentScore,
    comboMultiplier,
    zoneStatus,
    gpsStatus,
    handleCalibrate,
    startRecording,
    stopRecording,
    getRunResult,
  } = useTelemetryRecording(scoringMode, recordingMode, selectedLayout?.trackConfig);

  const handleSelectMode = (mode: Mode) => {
    // Tandem mode is now available (individual head-to-head)
    // Team Tandem will be a separate feature later
    setSelectedMode(mode);
    setShowModeModal(false);
  };

  // Load battle/tandem/team session and layout when IDs are present
  useEffect(() => {
    if (params?.battleId && !selectedLayout) {
      loadBattleLayout();
    } else if (params?.tandemId && !selectedLayout) {
      loadTandemLayout();
    } else if ((params as any)?.teamSessionId && !selectedLayout) {
      loadTeamSessionLayout();
    }
  }, [params?.battleId, params?.tandemId, (params as any)?.teamSessionId]);

  const loadBattleLayout = async () => {
    if (!params?.battleId) return;
    
    try {
      log.info('Loading battle layout', { battleId: params.battleId });
      const battle = await getBattle(params.battleId);
      
      if (battle && battle.track_id) {
        // Load layout from track_id
        const layouts = await searchLayouts('', user?.current_event_id);
        const layout = layouts.find(l => l.id === battle.track_id);
        
        if (layout) {
          setSelectedLayout(layout);
          setSelectedMode('battle');
          setShowModeModal(false);
          log.info('Battle layout loaded', { layoutId: layout.id, name: layout.name });
        } else {
          log.warn('Battle layout not found', { trackId: battle.track_id });
          Alert.alert('Layout Not Found', 'The layout for this battle could not be found.');
        }
      } else {
        log.warn('Battle has no track_id', { battle });
        Alert.alert('Invalid Battle', 'This battle does not have a required layout.');
      }
    } catch (error: any) {
      log.error('Failed to load battle layout', error);
      Alert.alert('Error', 'Failed to load battle details. Please try again.');
    }
  };

  const loadTandemLayout = async () => {
    if (!params?.tandemId) return;
    
    try {
      log.info('Loading tandem layout', { tandemId: params.tandemId });
      const tandem = await getTandemChallenge(params.tandemId);
      
      if (tandem && tandem.track_id) {
        // Load layout from track_id
        const layouts = await searchLayouts('', user?.current_event_id);
        const layout = layouts.find(l => l.id === tandem.track_id);
        
        if (layout) {
          setSelectedLayout(layout);
          setSelectedMode('tandem');
          setShowModeModal(false);
          log.info('Tandem layout loaded', { layoutId: layout.id, name: layout.name });
        } else {
          log.warn('Tandem layout not found', { trackId: tandem.track_id });
          Alert.alert('Layout Not Found', 'The layout for this tandem challenge could not be found.');
        }
      } else {
        log.warn('Tandem has no track_id', { tandem });
        Alert.alert('Invalid Tandem', 'This tandem challenge does not have a required layout.');
      }
    } catch (error: any) {
      log.error('Failed to load tandem layout', error);
      Alert.alert('Error', 'Failed to load tandem details. Please try again.');
    }
  };

  const loadTeamSessionLayout = async () => {
    if (!(params as any)?.teamSessionId) return;
    
    try {
      const teamSessionId = (params as any)?.teamSessionId;
      log.info('Loading team session layout', { teamSessionId });
      const session = await getTeamSession(teamSessionId);
      
      if (session && session.track_id) {
        // Load layout from track_id
        const layouts = await searchLayouts('', user?.current_event_id);
        const layout = layouts.find(l => l.id === session.track_id);
        
        if (layout) {
          setSelectedLayout(layout);
          setSelectedMode('team_tandem');
          setShowModeModal(false);
          log.info('Team session layout loaded', { layoutId: layout.id, name: layout.name });
        } else {
          log.warn('Team session layout not found', { trackId: session.track_id });
          Alert.alert('Layout Not Found', 'The layout for this team session could not be found.');
        }
      } else {
        log.warn('Team session has no track_id', { session });
        Alert.alert('Invalid Team Session', 'This team session does not have a required layout.');
      }
    } catch (error: any) {
      log.error('Failed to load team session layout', error);
      Alert.alert('Error', 'Failed to load team session details. Please try again.');
    }
  };

  // Auto-switch to auto-start when layout is selected (for Solo, Battle, Tandem, and Team Tandem modes)
  useEffect(() => {
    if (selectedLayout && (selectedMode === 'solo' || selectedMode === 'battle' || selectedMode === 'tandem' || selectedMode === 'team_tandem')) {
      setRecordingMode('auto');
      log.info('Auto-start mode enabled', { layout: selectedLayout.name });
    }
  }, [selectedLayout, selectedMode]);

  // Load layouts when modal opens
  useEffect(() => {
    if (showLayoutModal) {
      loadLayouts();
    }
  }, [showLayoutModal]);

  // Search layouts when query changes
  useEffect(() => {
    if (showLayoutModal) {
      const timeoutId = setTimeout(() => {
        loadLayouts();
      }, 300); // Debounce search
      return () => clearTimeout(timeoutId);
    }
  }, [layoutSearchQuery, showLayoutModal]);

  const loadLayouts = async () => {
    setIsLoadingLayouts(true);
    try {
      log.info('Loading layouts', { query: layoutSearchQuery, eventId: user?.current_event_id });
      const layouts = await searchLayouts(layoutSearchQuery || '', user?.current_event_id);
      
      // Layouts are already sorted by likes in searchLayouts function
      // But we can add secondary sort by name for same likes
      const sortedLayouts = [...layouts].sort((a, b) => {
        // Primary sort: by likes (descending)
        const likesDiff = (b.likes || 0) - (a.likes || 0);
        if (likesDiff !== 0) return likesDiff;
        // Secondary sort: by name (ascending)
        return a.name.localeCompare(b.name);
      });
      
      setAvailableLayouts(sortedLayouts);
      log.info('Layouts loaded successfully', { 
        count: sortedLayouts.length, 
        query: layoutSearchQuery,
        sortedByLikes: true 
      });
    } catch (error: any) {
      log.error('Failed to load layouts', error);
      setAvailableLayouts([]);
      Alert.alert('Error', error?.message || 'Failed to load layouts. Please try again.');
    } finally {
      setIsLoadingLayouts(false);
    }
  };

  const handleToggleRecording = async () => {
    if (!isCalibrated) return;
    
    // Battle, Tandem, and Team Tandem modes require layout selection
    if ((selectedMode === 'battle' || selectedMode === 'tandem' || selectedMode === 'team_tandem') && !selectedLayout) {
      Alert.alert('Layout Required', `Please select a layout before starting a ${selectedMode === 'team_tandem' ? 'team tandem' : selectedMode}.`);
      return;
    }
    
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
      const result = getRunResult();
      if (result) {
        try {
          // Save run to storage (local + cloud)
          await saveRun(result);
          
          // Submit to leaderboard if applicable
          if (selectedMode === 'solo' && result.soloScore) {
            try {
              log.info('Submitting solo run to leaderboard', { score: result.soloScore.totalScore });
              await submitToLeaderboard(
                result.id,
                'global',
                result.soloScore.totalScore
              );
              log.info('Solo run submitted to leaderboard successfully');
            } catch (error: any) {
              log.warn('Failed to submit to leaderboard', error);
              // Don't block UI - leaderboard submission is secondary
            }
          } else if (selectedMode === 'battle' && result.onlineScore) {
            try {
              const score = result.onlineScore.overall;
              log.info('Submitting battle run to leaderboard', { score });
              
              // Submit to leaderboard
              await submitToLeaderboard(
                result.id,
                'battle',
                score
              );
              
              // If this is part of a battle challenge, submit the run to the battle
              if (currentBattleId) {
                try {
                  log.info('Submitting battle run to battle challenge', { battleId: currentBattleId });
                  await submitBattleRun(currentBattleId, result.id, score);
                  log.info('Battle run submitted successfully');
                } catch (battleError: any) {
                  log.warn('Failed to submit battle run', battleError);
                  // Don't block the UI - battle submission is secondary
                }
              }
              log.info('Battle run submitted to leaderboard successfully');
            } catch (error: any) {
              log.warn('Failed to submit to leaderboard', error);
              // Don't block UI
            }
          } else if (selectedMode === 'tandem' && result.onlineScore) {
            try {
              const score = result.onlineScore.overall;
              log.info('Submitting tandem run to leaderboard', { score });
              
              // Submit to leaderboard
              await submitToLeaderboard(
                result.id,
                'tandem',
                score
              );
              
              // If this is part of a tandem challenge, submit the run to the tandem
              if (currentTandemId) {
                try {
                  log.info('Submitting tandem run to tandem challenge', { tandemId: currentTandemId });
                  await submitTandemRun(currentTandemId, result.id);
                  log.info('Tandem run submitted successfully');
                } catch (tandemError: any) {
                  log.warn('Failed to submit tandem run', tandemError);
                  // Don't block the UI - tandem submission is secondary
                }
              }
              log.info('Tandem run submitted to leaderboard successfully');
            } catch (error: any) {
              log.warn('Failed to submit to leaderboard', error);
              // Don't block UI
            }
          } else if (selectedMode === 'team_tandem' && result.onlineScore && currentTeamSessionId) {
            try {
              const score = result.onlineScore.overall;
              log.info('Submitting team tandem run', { score, sessionId: currentTeamSessionId, runId: result.id });
              
              // Submit run to team session
              await submitTeamRun(currentTeamSessionId, result.id);
              log.info('Team tandem run submitted to session successfully');
              
              // Submit to team tandem leaderboard
              try {
              await submitToLeaderboard(
                result.id,
                'tandem' as any, // team_tandem uses tandem leaderboard type
                score
              );
                log.info('Team tandem run submitted to leaderboard successfully');
              } catch (leaderboardError: any) {
                log.warn('Failed to submit to leaderboard (non-critical)', leaderboardError);
              }
              
              // Check if all members have completed their runs
              try {
                const session = await getTeamSession(currentTeamSessionId);
                if (session) {
                  const members = await getTeamSessionMembers(currentTeamSessionId);
                  const allMembersHaveRuns = members.every((m: TeamMember) => m.run_id);
                  
                  if (allMembersHaveRuns) {
                    log.info('All team members have completed runs', { sessionId: currentTeamSessionId });
                    // Navigate to team results after a short delay
                    setTimeout(() => {
                      router.push(`/team-results?sessionId=${currentTeamSessionId}`);
                    }, 1500);
                  } else {
                    log.info('Waiting for other team members to complete runs', { 
                      completed: members.filter((m: TeamMember) => m.run_id).length,
                      total: members.length 
                    });
                  }
                }
              } catch (sessionError: any) {
                log.warn('Failed to check team session status (non-critical)', sessionError);
              }
              
              log.info('Team tandem run submitted successfully');
            } catch (error: any) {
              log.error('Failed to submit team tandem run', error);
              Alert.alert(
                'Submission Error',
                error?.message || 'Failed to submit team tandem run. The run was saved locally but may not be linked to the team session.',
                [{ text: 'OK' }]
              );
            }
          }
          
          log.info('Run saved successfully', { runId: result.id, mode: selectedMode });
          
          // For team tandem, show different post-recording options
          if (selectedMode === 'team_tandem' && currentTeamSessionId) {
            // Show menu with option to view team results
            setShowPostRecordingMenu(true);
          } else {
            // Show post-recording menu instead of alert
            setShowPostRecordingMenu(true);
          }
        } catch (error: any) {
          log.error('Failed to save run', error);
          const errorMessage = error?.message || 'Failed to save run. Please try again.';
          Alert.alert('Error', errorMessage, [{ text: 'OK' }]);
        }
      }
    }
  };

  // Auto-stop when run ends
  useEffect(() => {
    if (runState === 'SUMMARY' && isRecording) {
      stopRecording();
    }
  }, [runState, isRecording, stopRecording]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Modal
        visible={showModeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 500) : 400 }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Choose Mode</Text>
            
            <View style={styles.modeGrid}>
              <TouchableOpacity
                style={[styles.modeButton, { backgroundColor: colors.background }]}
                onPress={() => handleSelectMode('solo')}
              >
                <Trophy size={40} color={colors.primary} strokeWidth={2} />
                <Text style={[styles.modeButtonTitle, { color: colors.text }]}>Solo</Text>
                <Text style={[styles.modeButtonDesc, { color: colors.textSecondary }]}>
                  Practice and improve
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeButton, { backgroundColor: colors.background }]}
                onPress={() => handleSelectMode('battle')}
              >
                <Swords size={40} color="#FFFFFF" strokeWidth={2} />
                <Text style={[styles.modeButtonTitle, { color: colors.text }]}>Battle</Text>
                <Text style={[styles.modeButtonDesc, { color: colors.textSecondary }]}>
                  Challenge drivers
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tandemRow}>
              <TouchableOpacity
                style={[styles.tandemModeButton, { backgroundColor: colors.background }]}
                onPress={() => handleSelectMode('tandem')}
              >
                <Users size={32} color={colors.primary} strokeWidth={2} />
                <Text style={[styles.modeButtonTitle, { color: colors.text, fontSize: getResponsiveFontSize(14) }]}>Tandem</Text>
                <Text style={[styles.modeButtonDesc, { color: colors.textSecondary, fontSize: getResponsiveFontSize(11) }]}>
                  Head-to-head drift
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.siteLapButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  router.push('/sightlap');
                }}
              >
                <MapPin size={32} color="#FFFFFF" strokeWidth={2} />
                <Text style={[styles.siteLapText, { color: '#FFFFFF', fontSize: getResponsiveFontSize(12) }]}>
                  Sight Lap
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {!isCalibrated && (
          <View style={[styles.calibrationCard, { backgroundColor: colors.surface, padding: padding * 0.5 }]}>
            <Gauge size={getResponsiveFontSize(24)} color={colors.primary} strokeWidth={2} />
            <Text style={[styles.calibrationTitle, { color: colors.text, fontSize: getResponsiveFontSize(14) }]}>
              Calibration Required
            </Text>
            
            {selectedMode === 'team_tandem' && (
              <View style={[styles.teamTandemBanner, { backgroundColor: colors.primary + '20', borderColor: colors.primary, borderWidth: 1 }]}>
                <Users size={20} color={colors.primary} />
                <Text style={[styles.teamTandemText, { color: colors.primary, fontSize: getResponsiveFontSize(12) }]}>
                  TEAM TANDEM AUTO DETECT
                </Text>
              </View>
            )}
            {(selectedMode === 'solo' || selectedMode === 'battle' || selectedMode === 'tandem' || selectedMode === 'team_tandem') && (
              <View style={styles.layoutDropdownContainer}>
                <Text style={[styles.layoutLabel, { color: colors.textSecondary, fontSize: getResponsiveFontSize(12) }]}>
                  Layout {(selectedMode === 'battle' || selectedMode === 'tandem' || selectedMode === 'team_tandem') && '(Required)'}
                </Text>
                <TouchableOpacity
                  style={[styles.layoutDropdown, { 
                    backgroundColor: colors.background, 
                    borderColor: selectedMode === 'battle' && !selectedLayout ? colors.error : colors.border 
                  }]}
                  onPress={() => setShowLayoutModal(true)}
                >
                  <Text style={[styles.layoutDropdownText, { color: selectedLayout ? colors.text : colors.textSecondary, fontSize: getResponsiveFontSize(14) }]}>
                    {selectedLayout ? selectedLayout.name : 'Select Layout'}
                  </Text>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </TouchableOpacity>
                {(selectedMode === 'battle' || selectedMode === 'tandem' || selectedMode === 'team_tandem') && !selectedLayout && (
                  <Text style={[styles.errorText, { color: colors.error, fontSize: getResponsiveFontSize(10) }]}>
                    Layout selection is required for {selectedMode === 'battle' ? 'Battle' : selectedMode === 'tandem' ? 'Tandem' : 'Team Tandem'} mode
                  </Text>
                )}
                {selectedLayout && (
                  <View style={[styles.layoutInfo, { backgroundColor: colors.background, marginTop: 8 }]}>
                    <Text style={[styles.layoutInfoText, { color: colors.primary, fontSize: getResponsiveFontSize(12), fontWeight: '700', marginBottom: 4 }]}>
                      Layout: {selectedLayout.name}
                    </Text>
                    <Text style={[styles.layoutInfoText, { color: colors.textSecondary, fontSize: getResponsiveFontSize(11) }]}>
                      {selectedLayout.eventName && `${selectedLayout.eventName} • `}
                      Auto-start: {recordingMode === 'auto' ? 'Enabled ✓' : 'Disabled'}
                    </Text>
                    {selectedLayout.likes !== undefined && (
                      <Text style={[styles.layoutInfoText, { color: colors.textSecondary, fontSize: getResponsiveFontSize(10) }]}>
                        {selectedLayout.likes || 0} {selectedLayout.likes === 1 ? 'like' : 'likes'}
                      </Text>
                    )}
                  </View>
                )}
                
                {/* AUTO START Indicator */}
                {recordingMode === 'auto' && selectedLayout && (
                  <View style={[styles.autoStartIndicator, { backgroundColor: colors.primary, marginTop: 12 }]}>
                    <Text style={[styles.autoStartText, { color: '#FFFFFF', fontSize: getResponsiveFontSize(14), fontWeight: '700' }]}>
                      AUTO START
                    </Text>
                    {zoneStatus === 'approaching_start' && (
                      <Text style={[styles.zoneStatusText, { color: '#FFFFFF', fontSize: getResponsiveFontSize(11), marginTop: 4 }]}>
                        Approaching start zone...
                      </Text>
                    )}
                    {zoneStatus === 'in_start' && (
                      <Text style={[styles.zoneStatusText, { color: '#FFFFFF', fontSize: getResponsiveFontSize(11), marginTop: 4 }]}>
                        In start zone - Ready to start
                      </Text>
                    )}
                    {zoneStatus === 'in_finish' && (
                      <Text style={[styles.zoneStatusText, { color: '#FFFFFF', fontSize: getResponsiveFontSize(11), marginTop: 4 }]}>
                        In finish zone
                      </Text>
                    )}
                  </View>
                )}
              </View>
            )}
            
            <TouchableOpacity
              style={[styles.calibrateButton, { backgroundColor: colors.primary, paddingHorizontal: padding * 0.75, paddingVertical: padding * 0.5 }]}
              onPress={handleCalibrate}
            >
              <Text style={[styles.calibrateButtonText, { fontSize: getResponsiveFontSize(12) }]}>Calibrate</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.scoreDisplay, { backgroundColor: colors.surface }]}>
          <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>
            {selectedMode === 'solo' ? 'Current Score' : 'Overall Score'}
          </Text>
          <Text style={[styles.scoreValue, { color: colors.primary }]}>
            {selectedMode === 'solo' 
              ? currentScore.toLocaleString()
              : currentScore > 0 
                ? `${Math.round(currentScore)}/100`
                : '0'}
          </Text>
          {selectedMode === 'solo' && comboMultiplier > 1 && (
            <Text style={[styles.multiplierText, { color: "#FFFFFF" }]}>
              {comboMultiplier.toFixed(1)}x Combo
            </Text>
          )}
          <Text style={[styles.modeIndicator, { color: colors.textSecondary }]}>
            Mode: {selectedMode === 'solo' && recordingMode === 'auto' 
              ? 'SOLO AUTO DETECT'
              : selectedMode === 'battle' && recordingMode === 'auto'
              ? 'BATTLE AUTO DETECT'
              : selectedMode === 'tandem' && recordingMode === 'auto'
              ? 'TANDEM AUTO DETECT'
              : selectedMode === 'team_tandem' && recordingMode === 'auto'
              ? 'TEAM TANDEM AUTO DETECT'
              : selectedMode ? selectedMode.toUpperCase().replace('_', ' ') : 'NONE'} • {runState === 'RUNNING' ? 'DRIFTING' : runState}
          </Text>
        </View>

        <View style={[styles.statsGrid, { paddingHorizontal: padding }]}>
          <View style={[styles.statBox, { backgroundColor: colors.surface, width: statBoxWidth }]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Speed</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {currentTelemetry ? `${msToMph(currentTelemetry.speed).toFixed(0)} mph` : '0 mph'}
            </Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surface, width: statBoxWidth }]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Angle</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {currentTelemetry ? `${radToDeg(Math.abs(currentTelemetry.driftAngle)).toFixed(0)}°` : '0°'}
            </Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surface, width: statBoxWidth }]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Duration</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {currentTelemetry && isRecording 
                ? `${Math.floor(currentTelemetry.t / 60)}:${Math.floor(currentTelemetry.t % 60).toString().padStart(2, '0')}`
                : '0:00'}
            </Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surface, width: statBoxWidth }]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>G-Force</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {currentTelemetry ? `${Math.abs(currentTelemetry.latG).toFixed(1)}g` : '0.0g'}
            </Text>
          </View>
        </View>

        {/* GPS Status Indicator */}
        {isRecording && gpsStatus !== 'active' && (
          <View style={[styles.gpsStatusIndicator, { 
            backgroundColor: gpsStatus === 'lost' ? colors.error : colors.success,
            marginHorizontal: padding,
            marginBottom: 12,
          }]}>
            <Text style={[styles.gpsStatusText, { color: '#FFFFFF' }]}>
              {gpsStatus === 'lost' ? '⚠️ GPS Signal Lost - Recording continues' : '✓ GPS Signal Resumed'}
            </Text>
          </View>
        )}

        {selectedMode === 'solo' && (
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>Solo Mode</Text>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Practice your drift skills. Scores are saved to your personal leaderboard only.
            </Text>
          </View>
        )}

        {selectedMode === 'battle' && (
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>Battle Mode</Text>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Battle mode requires a layout selection and auto-start. Challenge other drivers after completing your run.
            </Text>
            {!selectedLayout && (
              <Text style={[styles.warningText, { color: colors.warning, marginTop: 8 }]}>
                ⚠️ Please select a layout to continue
              </Text>
            )}
          </View>
        )}

        {selectedMode === 'tandem' && (
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>Tandem Mode</Text>
            {currentTandemPosition && (
              <View style={[styles.positionBanner, { 
                backgroundColor: currentTandemPosition === 'lead' ? colors.primary + '20' : colors.secondary + '20',
                borderColor: currentTandemPosition === 'lead' ? colors.primary : colors.secondary,
                borderWidth: 1,
                marginBottom: 12,
                padding: 12,
                borderRadius: 8,
              }]}>
                <Text style={[styles.positionText, { 
                  color: currentTandemPosition === 'lead' ? colors.primary : colors.secondary,
                  fontSize: getResponsiveFontSize(14),
                  fontWeight: '700',
                }]}>
                  Position: {currentTandemPosition.toUpperCase()}
                </Text>
              </View>
            )}
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Tandem mode requires a layout selection and auto-start. Head-to-head drift competition with another driver.
              {currentTandemPosition === 'lead' && ' You are the lead driver - set the pace!'}
              {currentTandemPosition === 'chase' && ' You are the chase driver - follow the lead closely!'}
            </Text>
            {!selectedLayout && (
              <Text style={[styles.warningText, { color: colors.warning, marginTop: 8 }]}>
                ⚠️ Please select a layout to continue
              </Text>
            )}
          </View>
        )}

        {selectedMode === 'team_tandem' && (
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>Team Tandem Mode</Text>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Team Tandem mode requires a layout selection and auto-start. Drift with your team (2-6 drivers). Team score is the sum of all members' scores.
            </Text>
            {!selectedLayout && (
              <Text style={[styles.warningText, { color: colors.warning, marginTop: 8 }]}>
                ⚠️ Please select a layout to continue
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {recordingMode === 'manual' && (
        <View style={[styles.controlsContainer, { backgroundColor: colors.surface, paddingBottom: insets.bottom }]}>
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
              <Square size={28} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
            )}
            <Text style={styles.recordButtonText}>
              {isRecording ? 'Stop' : 'Start'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Layout Selection Modal */}
      <Modal
        visible={showLayoutModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLayoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.layoutModalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.layoutModalHeader}>
              <Text style={[styles.layoutModalTitle, { color: colors.text }]}>Select Layout</Text>
              <TouchableOpacity onPress={() => setShowLayoutModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={[styles.searchContainer, { backgroundColor: colors.background }]}>
              <Search size={20} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search layouts..."
                placeholderTextColor={colors.textSecondary}
                value={layoutSearchQuery}
                onChangeText={(text) => {
                  setLayoutSearchQuery(text);
                  log.info('Layout search query changed', { query: text });
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {layoutSearchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setLayoutSearchQuery('');
                    log.info('Layout search cleared');
                  }}
                  style={styles.searchClearButton}
                >
                  <X size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
            
            {/* Layout count and sort info */}
            {!isLoadingLayouts && availableLayouts.length > 0 && (
              <View style={styles.layoutListHeader}>
                <Text style={[styles.layoutListHeaderText, { color: colors.textSecondary }]}>
                  {availableLayouts.length} layout{availableLayouts.length !== 1 ? 's' : ''} found
                  {layoutSearchQuery && ` for "${layoutSearchQuery}"`}
                </Text>
                <Text style={[styles.layoutListHeaderText, { color: colors.textSecondary, fontSize: 11 }]}>
                  Sorted by likes
                </Text>
              </View>
            )}
            
            <ScrollView style={styles.layoutList}>
              {/* Create Layout Button */}
              <TouchableOpacity
                style={[styles.layoutItem, { backgroundColor: colors.primary, marginBottom: 12 }]}
                onPress={() => {
                  setShowLayoutModal(false);
                  router.push('/sightlap');
                }}
              >
                <MapPin size={24} color="#FFFFFF" />
                <Text style={[styles.layoutItemText, { color: '#FFFFFF', fontWeight: '700' }]}>
                  Create New Layout
                </Text>
                <ChevronDown size={20} color="#FFFFFF" />
              </TouchableOpacity>

              {/* Layout List */}
              {isLoadingLayouts ? (
                <View style={styles.loadingContainer}>
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading layouts...</Text>
                </View>
              ) : availableLayouts.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <MapPin size={48} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    {layoutSearchQuery ? 'No layouts found' : 'No layouts available'}
                  </Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    Create a layout using Sight Lap
                  </Text>
                </View>
              ) : (
                availableLayouts.map((layout) => (
                  <TouchableOpacity
                    key={layout.id}
                    style={[
                      styles.layoutItem,
                      {
                        backgroundColor: selectedLayout?.id === layout.id ? colors.primary : colors.background,
                        borderColor: selectedLayout?.id === layout.id ? colors.primary : colors.border,
                        borderWidth: selectedLayout?.id === layout.id ? 2 : 1,
                      },
                    ]}
                    onPress={() => {
                      log.info('Layout selected from modal', { 
                        layoutId: layout.id, 
                        name: layout.name,
                        mode: selectedMode,
                        hasLikes: layout.likes || 0
                      });
                      setSelectedLayout(layout);
                      setShowLayoutModal(false);
                      
                      // Auto-start mode is enabled via useEffect when layout is selected
                      // Verify it's enabled
                      if (selectedMode === 'battle' || selectedMode === 'tandem' || selectedMode === 'team_tandem') {
                        log.info('Layout selected for battle/tandem', { 
                          layoutId: layout.id,
                          mode: selectedMode,
                          autoStartEnabled: true
                        });
                      }
                    }}
                  >
                    <MapPin size={24} color={selectedLayout?.id === layout.id ? '#FFFFFF' : colors.primary} />
                    <View style={styles.layoutItemInfo}>
                      <Text
                        style={[
                          styles.layoutItemText,
                          { color: selectedLayout?.id === layout.id ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {layout.name}
                      </Text>
                      {layout.eventName && (
                        <Text
                          style={[
                            styles.layoutItemEvent,
                            { color: selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
                          ]}
                        >
                          {layout.eventName}
                        </Text>
                      )}
                      {layout.likes !== undefined && (
                        <View style={styles.layoutItemLikesContainer}>
                          <Heart 
                            size={12} 
                            color={selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary}
                            fill={selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : 'none'}
                          />
                          <Text
                            style={[
                              styles.layoutItemLikes,
                              { color: selectedLayout?.id === layout.id ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
                            ]}
                          >
                            {layout.likes || 0}
                          </Text>
                        </View>
                      )}
                    </View>
                    {selectedLayout?.id === layout.id && (
                      <View style={styles.selectedIndicator}>
                        <Text style={styles.selectedIndicatorText}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Post-Recording Menu Modal */}
      <Modal
        visible={showPostRecordingMenu}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowPostRecordingMenu(false);
          router.back();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, width: width ? Math.min(width - 48, 400) : 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Run Complete
              </Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => {
                  setShowPostRecordingMenu(false);
                  router.back();
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={24} color={colors.text} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setShowPostRecordingMenu(false);
                  // Start new run - reset state
                  setSelectedMode(null);
                  setSelectedLayout(null);
                  setShowModeModal(true);
                }}
              >
                <Play size={20} color="#FFFFFF" />
                <Text style={styles.modalButtonText}>Start New Run</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                onPress={() => {
                  setShowPostRecordingMenu(false);
                  const result = getRunResult();
                  if (result) {
                    if (selectedMode === 'team_tandem' && currentTeamSessionId) {
                      router.push(`/run-detail?runId=${result.id}&teamSessionId=${currentTeamSessionId}`);
                    } else {
                      router.push(`/run-detail?runId=${result.id}`);
                    }
                  } else {
                    router.push('/history');
                  }
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>View Run</Text>
              </TouchableOpacity>
              
              {selectedMode === 'team_tandem' && currentTeamSessionId && (
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    setShowPostRecordingMenu(false);
                    router.push(`/team-results?sessionId=${currentTeamSessionId}`);
                  }}
                >
                  <Users size={20} color="#FFFFFF" />
                  <Text style={styles.modalButtonText}>View Team Results</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.secondary }]}
                onPress={async () => {
                  const result = getRunResult();
                  if (result) {
                    try {
                      await Share.share({
                        message: `Check out my drift run!\nScore: ${result.soloScore?.totalScore || result.onlineScore?.overall || 0}`,
                      });
                    } catch (error: any) {
                      log.error('Share error', error);
                    }
                  }
                }}
              >
                <Share2 size={20} color={colors.text} />
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Export Run</Text>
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
  headerButton: {
    padding: 8,
  },
  scrollContent: {
    // padding will be set dynamically
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    // width will be set dynamically
    padding: 24,
    borderRadius: 20,
    maxWidth: 500, // Limit on tablets
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    width: '100%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  modeButton: {
    flex: 1,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  tandemRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  tandemModeButton: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
  siteLapButton: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  siteLapText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  layoutDropdownContainer: {
    width: '100%',
    marginTop: 16,
    marginBottom: 16,
  },
  layoutLabel: {
    fontWeight: '600',
    marginBottom: 8,
  },
  layoutDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  layoutDropdownText: {
    flex: 1,
    fontWeight: '600',
  },
  layoutModalContent: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    borderRadius: 20,
    padding: 24,
  },
  layoutModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  layoutModalTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  searchClearButton: {
    padding: 4,
    marginLeft: 4,
  },
  layoutListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  layoutListHeaderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  layoutList: {
    maxHeight: 400,
  },
  layoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  layoutItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  layoutItemInfo: {
    flex: 1,
    marginLeft: 8,
  },
  layoutItemEvent: {
    fontSize: 12,
    marginTop: 4,
  },
  layoutItemLikesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  layoutItemLikes: {
    fontSize: 11,
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIndicatorText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  emptyContainer: {
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 12,
    marginTop: 8,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalButtons: {
    width: '100%',
    gap: 16,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    marginTop: 4,
    fontStyle: 'italic',
  },
  layoutInfo: {
    padding: 8,
    borderRadius: 8,
  },
  layoutInfoText: {
    fontSize: 11,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modeButtonTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 4,
  },
  modeButtonDesc: {
    fontSize: 12,
    textAlign: 'center',
  },
  calibrationCard: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    marginHorizontal: 12,
  },
  calibrationTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 4,
  },
  calibrationText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  teamTandemBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  teamTandemText: {
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  calibrateButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  calibrateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  scoreDisplay: {
    padding: 32,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  scoreLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 56,
    fontWeight: '900',
    marginBottom: 8,
  },
  multiplierText: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 8,
  },
  modeIndicator: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statBox: {
    // width will be set dynamically
    padding: 16,
    borderRadius: 12,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  infoCard: {
    padding: 20,
    borderRadius: 16,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
  autoStartIndicator: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoStartText: {
    textAlign: 'center',
  },
  zoneStatusText: {
    textAlign: 'center',
    opacity: 0.9,
  },
  gpsStatusIndicator: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  positionBanner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionText: {
    textAlign: 'center',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  recordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 20,
    borderRadius: 16,
  },
  recordButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});
