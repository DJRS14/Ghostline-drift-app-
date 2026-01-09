import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { 
  History, 
  Play,
  Trash2,
  Calendar,
  MapPin,
  Trophy,
  Clock,
  ChevronRight,
  Filter,
  X,
  CheckSquare,
  Square as UncheckedSquare,
  Gauge,
  Video,
  Swords,
  Users,
  Ghost,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadAllRuns, deleteRun, StoredRun } from '@/services/runStorage';
import { msToMph, radToDeg } from '@/utils/telemetry';
import { createLogger } from '@/utils/logger';
import { SkeletonCard } from '@/components/SkeletonLoader';
import { EmptyState } from '@/components/EmptyState';

const log = createLogger('History');

export default function HistoryScreen() {
  const { theme } = useAuth();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];

  const router = useRouter();
  const [selectedRun, setSelectedRun] = useState<string | null>(null);
  const [runs, setRuns] = useState<StoredRun[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [ghostMode, setGhostMode] = useState(false);
  const [selectedGhostRuns, setSelectedGhostRuns] = useState<string[]>([]);
  const [filters, setFilters] = useState({
    layoutName: false,
    liveTelemetry: false,
    solo: false,
    battle: false,
    tandem: false,
    teamTandem: false,
    cameraOverlay: false,
  });

  useEffect(() => {
    loadRuns();
  }, []);

  // Reload runs when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadRuns();
    }, [])
  );

  const [error, setError] = useState<string | null>(null);

  const loadRuns = async () => {
    try {
      setIsLoading(true);
      setError(null);
      log.info('Loading runs from storage');
      const loadedRuns = await loadAllRuns();
      log.info('Runs loaded successfully', { count: loadedRuns.length });
      
      if (!Array.isArray(loadedRuns)) {
        const error = new Error(`Invalid runs data format: ${typeof loadedRuns}`);
        log.error('Invalid runs data format', error);
        setError('Invalid data format');
        setRuns([]);
        return;
      }
      
      setRuns(loadedRuns);
    } catch (error: any) {
      log.error('Failed to load runs', error);
      setError(error?.message || 'Failed to load run history');
      setRuns([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRun = async (runId: string) => {
    if (!runId) {
      console.error('Cannot delete run: invalid ID');
      return;
    }

    try {
      const success = await deleteRun(runId);
      if (success) {
        await loadRuns(); // Reload the list
      } else {
        console.error('Delete run returned false');
        // Optionally show error to user
      }
    } catch (error: any) {
      console.error('Failed to delete run:', error);
      
      // Optionally show error to user
      if (error?.message) {
        console.error('Delete run error:', error.message);
      }
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getMaxSpeed = (run: StoredRun): number => {
    if (run.samples.length === 0) return 0;
    return Math.max(...run.samples.map(s => msToMph(s.speed)));
  };

  const getMaxAngle = (run: StoredRun): number => {
    if (run.samples.length === 0) return 0;
    return Math.max(...run.samples.map(s => radToDeg(Math.abs(s.driftAngle))));
  };

  const mockRuns: StoredRun[] = [
  ];

  const getTypeIcon = (mode: string) => {
    switch (mode) {
      case 'solo':
      case 'online':
      case 'battle':
        return <Trophy size={20} color="#FFFFFF" strokeWidth={2} />;
      case 'tandem':
        return <Trophy size={20} color={colors.primary} strokeWidth={2} />;
      default:
        return <Play size={20} color={colors.primary} strokeWidth={2} />;
    }
  };

  const getTypeLabel = (mode: string) => {
    switch (mode) {
      case 'solo':
        return 'Solo Run';
      case 'online':
        return 'Online Run';
      case 'battle':
        return 'Battle';
      case 'tandem':
        return 'Team Tandem';
      default:
        return 'Drift Run';
    }
  };

  // Filter runs based on selected filters
  const filteredRuns = useMemo(() => {
    if (!runs.length) return [];
    
    let filtered = runs;
    
    // Apply mode filters
    if (filters.solo) {
      filtered = filtered.filter(run => run.mode === 'solo');
    }
    if (filters.battle) {
      filtered = filtered.filter(run => run.mode === 'battle');
    }
    if (filters.tandem) {
      filtered = filtered.filter(run => run.mode === 'tandem' && !run.metadata?.teamTandem);
    }
    if (filters.teamTandem) {
      filtered = filtered.filter(run => run.mode === 'tandem' && run.metadata?.teamTandem);
    }
    if (filters.liveTelemetry) {
      // Live telemetry runs have no soloScore or onlineScore
      filtered = filtered.filter(run => !run.soloScore && !run.onlineScore);
    }
    if (filters.cameraOverlay) {
      filtered = filtered.filter(run => !!run.videoUri);
    }
    if (filters.layoutName) {
      // Filter by layout name if metadata has trackName
      filtered = filtered.filter(run => !!run.metadata?.trackName);
    }
    
    // If no filters are active, show all runs
    const hasActiveFilters = Object.values(filters).some(v => v === true);
    return hasActiveFilters ? filtered : runs;
  }, [runs, filters]);

  const displayRuns = filteredRuns.length > 0 ? filteredRuns : [];

  // Get GPS thumbnail for a run (first sample with location)
  const getGpsThumbnail = (run: StoredRun) => {
    const sampleWithLocation = run.samples.find(s => s.latitude && s.longitude);
    return sampleWithLocation ? { latitude: sampleWithLocation.latitude!, longitude: sampleWithLocation.longitude! } : null;
  };

  // Get highest multiplier for solo runs
  const getHighestMultiplier = (run: StoredRun): number => {
    if (!run.soloScore) return 0;
    // Calculate from combo multiplier if available, otherwise estimate from score
    return run.soloScore.bestComboScore > 0 ? Math.round(run.soloScore.bestComboScore / 1000) : 0;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with Filter and GHOST Mode */}
      <View style={[styles.filterHeader, { paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 8 }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Run History</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={[
              styles.ghostModeButton, 
              { 
                backgroundColor: ghostMode ? colors.primary : colors.surface,
                marginRight: 8,
              }
            ]}
            onPress={() => {
              setGhostMode(!ghostMode);
              if (!ghostMode) {
                setSelectedGhostRuns([]);
              }
            }}
          >
            <Ghost size={20} color={ghostMode ? '#FFFFFF' : colors.text} />
            <Text style={[styles.ghostModeButtonText, { color: ghostMode ? '#FFFFFF' : colors.text }]}>
              GHOST
            </Text>
            {ghostMode && selectedGhostRuns.length > 0 && (
              <View style={[styles.ghostBadge, { backgroundColor: '#FFFFFF' }]}>
                <Text style={[styles.ghostBadgeText, { color: colors.primary }]}>
                  {selectedGhostRuns.length}/3
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, { backgroundColor: colors.surface }]}
            onPress={() => setShowFilterModal(true)}
          >
            <Filter size={20} color={colors.text} />
            <Text style={[styles.filterButtonText, { color: colors.text }]}>Filter</Text>
            {Object.values(filters).some(v => v === true) && (
              <View style={[styles.filterBadge, { backgroundColor: colors.primary }]} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* GHOST Mode Instructions */}
      {ghostMode && (
        <View style={[styles.ghostModeBanner, { backgroundColor: colors.primary, marginHorizontal: 16, marginBottom: 8 }]}>
          <Text style={[styles.ghostModeBannerText, { color: '#FFFFFF' }]}>
            {selectedGhostRuns.length === 0 
              ? 'Select up to 3 runs to compare GPS tracks'
              : `Selected ${selectedGhostRuns.length} run${selectedGhostRuns.length > 1 ? 's' : ''}. ${selectedGhostRuns.length < 3 ? 'Select more or tap a selected run to view.' : 'Tap a selected run to view with GHOST overlay.'}`
            }
          </Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
          <History size={24} color={colors.primary} strokeWidth={2} />
          <View style={styles.infoContent}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>
              {displayRuns.length} {Object.values(filters).some(v => v === true) ? 'Filtered' : 'Total'} Runs
            </Text>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Runs auto-delete after 30 days
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ) : displayRuns.length === 0 ? (
          <EmptyState
            icon={<History size={64} color={colors.textSecondary} strokeWidth={1.5} />}
            title="No Runs Yet"
            message="Complete your first drift session to see it here. Start a run from the Drift Scoring screen!"
            actionLabel="Start a Run"
            onAction={() => router.push('/scoring')}
          />
        ) : (
          displayRuns.map((run) => {
            const gpsThumbnail = getGpsThumbnail(run);
            const isLiveTelemetry = !run.soloScore && !run.onlineScore;
            const isCameraOverlay = !!run.videoUri;
            
            return (
              <TouchableOpacity
                key={run.id}
                style={[
                  styles.runCard,
                  { 
                    backgroundColor: colors.surface,
                    borderColor: ghostMode && selectedGhostRuns.includes(run.id) 
                      ? colors.primary 
                      : selectedRun === run.id 
                      ? colors.primary 
                      : 'transparent',
                    borderWidth: ghostMode && selectedGhostRuns.includes(run.id) ? 3 : 1,
                  },
                ]}
                onPress={() => {
                  if (ghostMode) {
                    // GHOST Mode: Toggle selection
                    if (selectedGhostRuns.includes(run.id)) {
                      // Deselect
                      setSelectedGhostRuns(prev => prev.filter(id => id !== run.id));
                    } else if (selectedGhostRuns.length >= 3) {
                      // Limit reached
                      Alert.alert('Limit Reached', 'You can select up to 3 runs for GHOST overlay.');
                    } else {
                      // Select
                      setSelectedGhostRuns(prev => [...prev, run.id]);
                    }
                  } else {
                    // Normal mode: Navigate to detailed run view
                    if (selectedGhostRuns.length > 0) {
                      // If we have ghost runs selected, navigate with them
                      router.push({
                        pathname: '/run-detail',
                        params: { 
                          runId: run.id,
                          ghostRuns: selectedGhostRuns.filter(id => id !== run.id).join(','),
                        },
                      });
                    } else {
                      router.push({
                        pathname: '/run-detail',
                        params: { runId: run.id },
                      });
                    }
                  }
                }}
                onLongPress={() => {
                  // Long press in GHOST mode: Navigate to first selected run with others as ghosts
                  if (ghostMode && selectedGhostRuns.length > 0) {
                    const firstRunId = selectedGhostRuns[0];
                    const otherGhostRuns = selectedGhostRuns.slice(1).join(',');
                    router.push({
                      pathname: '/run-detail',
                      params: { 
                        runId: firstRunId,
                        ghostRuns: otherGhostRuns,
                      },
                    });
                  }
                }}
                activeOpacity={0.7}
              >
                {/* GPS Map Thumbnail */}
                {gpsThumbnail && (
                  <View style={[styles.gpsThumbnail, { backgroundColor: colors.background }]}>
                    <MapPin size={24} color={colors.primary} />
                    <Text style={[styles.gpsThumbnailText, { color: colors.textSecondary }]}>
                      GPS Track
                    </Text>
                  </View>
                )}

                <View style={styles.runHeader}>
                  <View style={styles.runTypeContainer}>
                    {getTypeIcon(run.mode)}
                    <Text style={[styles.runType, { color: colors.text }]}>
                      {getTypeLabel(run.mode)}
                    </Text>
                  </View>
                  <ChevronRight size={20} color={colors.textSecondary} strokeWidth={2} />
                </View>

                {/* Run-specific display based on type */}
                {isLiveTelemetry && (
                  <View style={styles.runMetadata}>
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary }]}>Top Speed</Text>
                    <Text style={[styles.metadataValue, { color: colors.text }]}>
                      {getMaxSpeed(run).toFixed(0)} mph
                    </Text>
                  </View>
                )}

                {run.mode === 'solo' && run.soloScore && (
                  <View style={styles.runMetadata}>
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary }]}>End Score</Text>
                    <Text style={[styles.metadataValue, { color: colors.text }]}>
                      {run.soloScore.totalScore.toLocaleString()} pts
                    </Text>
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary, marginTop: 4 }]}>Highest Multiplier</Text>
                    <Text style={[styles.metadataValue, { color: colors.text }]}>
                      {getHighestMultiplier(run)}x
                    </Text>
                  </View>
                )}

                {run.mode === 'battle' && run.metadata && (
                  <View style={styles.runMetadata}>
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary }]}>
                      {run.metadata.battleResult === 'win' ? 'Win' : run.metadata.battleResult === 'loss' ? 'Loss' : 'Tie'}
                    </Text>
                    {run.metadata.battleOpponent && (
                      <Text style={[styles.metadataValue, { color: colors.text }]}>
                        vs. {run.metadata.battleOpponent}
                      </Text>
                    )}
                  </View>
                )}

                {run.mode === 'tandem' && run.metadata && !run.metadata.teamTandem && (
                  <View style={styles.runMetadata}>
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary }]}>
                      {run.metadata.tandemResult === 'win' ? 'Win' : run.metadata.tandemResult === 'loss' ? 'Loss' : 'Tie'}
                    </Text>
                    {(run.metadata as any).tandemOpponent && (
                      <Text style={[styles.metadataValue, { color: colors.text }]}>
                        vs. {(run.metadata as any).tandemOpponent}
                      </Text>
                    )}
                    {run.metadata.battleOpponent && !(run.metadata as any).tandemOpponent && (
                      <Text style={[styles.metadataValue, { color: colors.text }]}>
                        vs. {run.metadata.battleOpponent}
                      </Text>
                    )}
                    {run.onlineScore && (
                      <Text style={[styles.metadataLabel, { color: colors.textSecondary, marginTop: 4 }]}>Score</Text>
                    )}
                    {run.onlineScore && (
                      <Text style={[styles.metadataValue, { color: colors.text }]}>
                        {run.onlineScore.overall}/100
                      </Text>
                    )}
                  </View>
                )}

                {run.mode === 'tandem' && run.metadata?.teamTandem && (
                  <View style={styles.runMetadata}>
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary }]}>Team Name</Text>
                    <Text style={[styles.metadataValue, { color: colors.text }]}>
                      {run.metadata.teamMembers?.join(', ') || 'Team'}
                    </Text>
                    {run.onlineScore && (
                      <Text style={[styles.metadataLabel, { color: colors.textSecondary, marginTop: 4 }]}>Total Team Score</Text>
                    )}
                    {run.onlineScore && (
                      <Text style={[styles.metadataValue, { color: colors.text }]}>
                        {run.onlineScore.overall.toLocaleString()}
                      </Text>
                    )}
                  </View>
                )}

                {isCameraOverlay && (
                  <View style={styles.runMetadata}>
                    <Video size={16} color={colors.primary} />
                    <Text style={[styles.metadataLabel, { color: colors.textSecondary, marginLeft: 4 }]}>Camera Overlay</Text>
                  </View>
                )}

                <View style={styles.runDetails}>
                  <View style={styles.detailRow}>
                    <Calendar size={16} color={colors.textSecondary} strokeWidth={2} />
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                      {new Date(run.timestamp).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                </View>

                <View style={styles.runActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.primary }]}
                    onPress={(e) => {
                      e.stopPropagation();
                      router.push({
                        pathname: '/run-detail',
                        params: { runId: run.id },
                      });
                    }}
                  >
                    <Play size={18} color="#FFFFFF" strokeWidth={2} />
                    <Text style={styles.actionButtonText}>View</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.error }]}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteRun(run.id);
                    }}
                  >
                    <Trash2 size={18} color="#FFFFFF" strokeWidth={2} />
                    <Text style={styles.actionButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Filter Runs</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterList}>
              {[
                { key: 'layoutName', label: 'Layout Name', icon: MapPin },
                { key: 'liveTelemetry', label: 'Live Telemetry', icon: Gauge },
                { key: 'solo', label: 'Solo', icon: Trophy },
                { key: 'battle', label: 'Battle', icon: Swords },
                { key: 'tandem', label: 'Tandem', icon: Users },
                { key: 'teamTandem', label: 'Team Tandem', icon: Users },
                { key: 'cameraOverlay', label: 'Camera Overlay', icon: Video },
              ].map((filter) => (
                <TouchableOpacity
                  key={filter.key}
                  style={[styles.filterItem, { backgroundColor: colors.background }]}
                  onPress={() => {
                    setFilters(prev => ({
                      ...prev,
                      [filter.key]: !prev[filter.key as keyof typeof prev],
                    }));
                  }}
                >
                  <filter.icon size={20} color={colors.text} />
                  <Text style={[styles.filterItemText, { color: colors.text }]}>
                    {filter.label}
                  </Text>
                  {filters[filter.key as keyof typeof filters] ? (
                    <CheckSquare size={24} color={colors.primary} />
                  ) : (
                    <UncheckedSquare size={24} color={colors.textSecondary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.clearFiltersButton, { backgroundColor: colors.secondary }]}
              onPress={() => {
                setFilters({
                  layoutName: false,
                  liveTelemetry: false,
                  solo: false,
                  battle: false,
                  tandem: false,
                  teamTandem: false,
                  cameraOverlay: false,
                });
              }}
            >
              <Text style={[styles.clearFiltersText, { color: colors.text }]}>Clear All Filters</Text>
            </TouchableOpacity>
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
  scrollContent: {
    padding: 16,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
  },
  emptyState: {
    padding: 48,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  runCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 2,
  },
  runHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  runTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  runType: {
    fontSize: 16,
    fontWeight: '700',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '800',
  },
  runDetails: {
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  runActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ghostModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    position: 'relative',
  },
  ghostModeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  ghostBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ghostBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  ghostModeBanner: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  ghostModeBannerText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    position: 'relative',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  gpsThumbnail: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsThumbnailText: {
    fontSize: 12,
    marginTop: 4,
  },
  runMetadata: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 8,
  },
  metadataLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metadataValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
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
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  filterList: {
    maxHeight: 400,
  },
  filterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  filterItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  clearFiltersButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  clearFiltersText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
