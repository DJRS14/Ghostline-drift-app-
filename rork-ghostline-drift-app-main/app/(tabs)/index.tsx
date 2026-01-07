import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated, Platform, Alert, Image, useWindowDimensions, Modal, Share } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { 
  Gauge, 
  Trophy, 
  Video, 
  History, 
  User,
  Users,
  Bluetooth,
  TrendingUp,
  X,
  Share2,
  Swords,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useEffect, useRef, useState } from "react";
import { SPONSOR_LOGOS } from '@/constants/sponsors';
import { getRunStats } from '@/services/runStorage';
import { getUserLeaderboardRank, getPendingBattleCount, getPendingTandemCount, getUnviewedBattleResults, markBattleResultsViewed } from '@/services/api';
import { getCardWidth, getResponsivePadding, getResponsiveFontSize, isSmallDevice, isTablet } from '@/utils/responsive';
import { createLogger } from '@/utils/logger';
import ErrorBoundary from '@/components/ErrorBoundary';

const log = createLogger('Home');

interface FeatureCard {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  route: string;
  isPremium: boolean;
  color: string;
  hasNotification?: boolean;
  notificationCount?: number;
}

export default function DashboardScreen() {
  const { user, theme } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const scrollX = useRef(new Animated.Value(0)).current;
  const [isBluetoothConnected, setIsBluetoothConnected] = useState(false);
  const [totalRuns, setTotalRuns] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [bestScoreLabel, setBestScoreLabel] = useState('Best Score');
  const [currentScoreIndex, setCurrentScoreIndex] = useState(0);
  const [scoreVariants, setScoreVariants] = useState<Array<{label: string; value: number; unit?: string}>>([]);
  const [pendingBattleCount, setPendingBattleCount] = useState(0);
  const [pendingTandemCount, setPendingTandemCount] = useState(0);
  const [showBattleResultsModal, setShowBattleResultsModal] = useState(false);
  const [battleResult, setBattleResult] = useState<any>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  
  // Calculate responsive card width using current screen width
  // These values are memoized to ensure consistent 2x3 grid layout that persists
  const padding = React.useMemo(() => getResponsivePadding(24), []);
  const gap = 16; // Fixed gap for consistent grid spacing
  const CARD_WIDTH = React.useMemo(() => {
    if (!width || width === 0) {
      // Fallback if width is not available yet
      return 180;
    }
    // Calculate card width: (screen width - padding on both sides - gap between cards) / 2
    const totalPadding = padding * 2; // Left and right padding from scrollContent
    const availableWidth = width - totalPadding - gap; // Subtract gap for space between cards
    const calculatedWidth = Math.floor(availableWidth / 2);
    // Ensure minimum width to prevent layout breaking
    const finalWidth = Math.max(calculatedWidth, 150);
    if (__DEV__) {
      console.log('📐 2x3 Grid - Screen Width:', width, 'Card Width:', finalWidth, 'Padding:', padding, 'Gap:', gap, 'Available Width:', availableWidth);
    }
    return finalWidth;
  }, [padding, gap, width]);

  useEffect(() => {
    const sponsorWidth = 150;
    const totalWidth = SPONSOR_LOGOS.length * (sponsorWidth + 16);
    
    Animated.loop(
      Animated.timing(scrollX, {
        toValue: -totalWidth,
        duration: totalWidth * 30,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  useEffect(() => {
    loadStats();
    loadPendingBattleCount();
    checkForBattleResults();
  }, []);

  // Check for battle results when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      checkForBattleResults();
    }, [])
  );

  const checkForBattleResults = async () => {
    try {
      log.info('Checking for battle results');
      const results = await getUnviewedBattleResults();
      if (results.length > 0) {
        setBattleResult(results[0]);
        setShowBattleResultsModal(true);
        log.info('Battle results found', { count: results.length });
      }
    } catch (error: any) {
      log.error('Failed to check for battle results', error);
      // Don't show error to user for this - it's a background check
    }
  };

  // Refresh pending battle count when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      loadPendingBattleCount();
      loadPendingTandemCount();
    }, [])
  );

  const loadPendingBattleCount = async () => {
    try {
      log.info('Loading pending battle count');
      const count = await getPendingBattleCount();
      setPendingBattleCount(count);
      log.info('Pending battle count loaded', { count });
    } catch (error: any) {
      log.error('Failed to load pending battle count', error);
      // Don't show error to user - just keep count at 0
      setPendingBattleCount(0);
    }
  };

  const loadPendingTandemCount = async () => {
    try {
      log.info('Loading pending tandem count');
      const count = await getPendingTandemCount();
      setPendingTandemCount(count);
      log.info('Pending tandem count loaded', { count });
    } catch (error: any) {
      log.error('Failed to load pending tandem count', error);
      // Don't show error to user - just keep count at 0
      setPendingTandemCount(0);
    }
  };

  // Rotate best score every 30 seconds
  useEffect(() => {
    if (scoreVariants.length === 0) return;

    const interval = setInterval(() => {
      setCurrentScoreIndex((prev) => (prev + 1) % scoreVariants.length);
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [scoreVariants.length]);

  // Update displayed score when index changes
  useEffect(() => {
    if (scoreVariants.length > 0 && currentScoreIndex < scoreVariants.length) {
      const variant = scoreVariants[currentScoreIndex];
      setBestScore(variant.value);
      setBestScoreLabel(variant.label + (variant.unit || ''));
    }
  }, [currentScoreIndex, scoreVariants]);

  const loadStats = async () => {
    try {
      setIsLoadingStats(true);
      setStatsError(null);
      log.info('Loading stats');
      
      const stats = await getRunStats();
      setTotalRuns(stats.totalRuns);
      
      // Fetch leaderboard ranks (async, won't block)
      const [globalRank, battleRank, tandemRank, teamTandemRank] = await Promise.all([
        getUserLeaderboardRank('global').catch((err) => {
          log.warn('Failed to get global rank', err);
          return null;
        }),
        getUserLeaderboardRank('battle').catch((err) => {
          log.warn('Failed to get battle rank', err);
          return null;
        }),
        getUserLeaderboardRank('tandem').catch((err) => {
          log.warn('Failed to get tandem rank', err);
          return null;
        }),
        getUserLeaderboardRank('team_tandem').catch((err) => {
          log.warn('Failed to get team tandem rank', err);
          return null;
        }),
      ]);
      
      // Create all score variants with proper formatting
      const variants = [
        { label: 'Best Solo Score', value: stats.bestSoloScore, unit: '' },
        { label: 'Battle Wins', value: stats.battleWins, unit: '' },
        { label: 'Tandem Wins', value: stats.tandemWins, unit: '' },
        { label: 'Team Tandem Score', value: stats.teamTandemScore, unit: '' },
        { label: 'Longest Drift', value: Math.round(stats.longestDriftSeconds), unit: 's' },
        { label: 'Highest Speed', value: Math.round(stats.highestSpeed), unit: ' mph' },
        { label: 'Highest Angle', value: Math.round(stats.highestAngle), unit: '°' },
      ];
      
      // Add leaderboard ranks if available
      if (globalRank) variants.push({ label: 'Global Rank', value: globalRank, unit: '' });
      if (battleRank) variants.push({ label: 'Battle Rank', value: battleRank, unit: '' });
      if (tandemRank) variants.push({ label: 'Tandem Rank', value: tandemRank, unit: '' });
      if (teamTandemRank) variants.push({ label: 'Team Tandem Rank', value: teamTandemRank, unit: '' });
      
      // Filter out variants with 0 values (except ranks which can be any number)
      const validVariants = variants.filter(v => 
        v.value > 0 || v.label.includes('Rank')
      );
      
      setScoreVariants(validVariants);
      
      // Select random variant on app open
      if (validVariants.length > 0) {
        const randomIndex = Math.floor(Math.random() * validVariants.length);
        setCurrentScoreIndex(randomIndex);
        setBestScore(validVariants[randomIndex].value);
        setBestScoreLabel(validVariants[randomIndex].label + (validVariants[randomIndex].unit || ''));
      } else {
        // Fallback to best score if no variants
        setBestScore(Math.max(stats.bestSoloScore, stats.bestOnlineScore));
        setBestScoreLabel('Best Score');
      }
      
      log.info('Stats loaded successfully', { totalRuns: stats.totalRuns, variantsCount: validVariants.length });
    } catch (error: any) {
      log.error('Failed to load stats', error);
      setStatsError(error?.message || 'Failed to load statistics');
    } finally {
      setIsLoadingStats(false);
    }
  };

  const features: FeatureCard[] = [
    {
      id: 'telemetry',
      title: 'Live Telemetry',
      subtitle: 'Real-time data',
      icon: <Gauge size={32} color={colors.primary} strokeWidth={2} />,
      route: '/telemetry',
      isPremium: true,
      color: colors.primary,
    },
    {
      id: 'scoring',
      title: 'Drift Scoring',
      subtitle: 'Video game style points',
      icon: <Trophy size={32} color="#FFFFFF" strokeWidth={2} />,
      route: '/scoring',
      isPremium: true,
      color: "#FFFFFF",
      hasNotification: pendingBattleCount > 0,
      notificationCount: pendingBattleCount,
    },
    {
      id: 'camera',
      title: 'Camera Overlay',
      subtitle: 'Record with data',
      icon: <Video size={32} color={colors.primary} strokeWidth={2} />,
      route: '/camera',
      isPremium: true,
      color: colors.primary,
    },
    {
      id: 'leaderboards',
      title: 'Leaderboards',
      subtitle: 'Global rankings',
      icon: <TrendingUp size={32} color="#FFFFFF" strokeWidth={2} />,
      route: '/leaderboards',
      isPremium: true,
      color: "#FFFFFF",
    },
    {
      id: 'history',
      title: 'Run History',
      subtitle: 'Past sessions',
      icon: <History size={32} color={colors.primary} strokeWidth={2} />,
      route: '/history',
      isPremium: true,
      color: colors.primary,
    },
    {
      id: 'friends',
      title: 'Friends',
      subtitle: 'Connect & compete',
      icon: <Users size={32} color={colors.text} strokeWidth={2} />,
      route: '/(tabs)/friends',
      isPremium: false,
      color: colors.text,
    },
  ];

  const handleCardPress = (feature: FeatureCard) => {
    try {
      // Haptic feedback for card press
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      
      console.log('🎯 Card pressed:', feature.title);
      console.log('   Premium feature:', feature.isPremium);
      console.log('   User subscription:', user?.hasActiveSubscription);
      console.log('   Full user object:', JSON.stringify(user, null, 2));
      
      // Check if premium feature requires subscription
      if (feature.isPremium && !user?.hasActiveSubscription) {
        console.log('⚠️ Premium feature requires subscription, redirecting...');
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        router.push('/subscription');
        return;
      }
      
      // Handle profile route specially (it's in tabs)
      if (feature.route === '/(tabs)/profile' || feature.id === 'profile') {
        console.log('✅ Navigating to profile');
        router.push('/(tabs)/profile');
        return;
      }
      
      // Navigate to the feature route
      console.log('✅ Navigating to:', feature.route);
      const route = feature.route.startsWith('/') ? feature.route : `/${feature.route}`;
      console.log('   Final route:', route);
      
      // Use replace for better navigation in Expo Router
      try {
        router.push(route as any);
        console.log('   Navigation command sent');
      } catch (navError) {
        console.error('   Navigation error:', navError);
        // Fallback: try with href
        router.push(route as any);
      }
    } catch (error: any) {
      console.error('❌ Navigation error:', error);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      Alert.alert('Error', `Unable to open ${feature.title}. ${error?.message || 'Please try again.'}`);
    }
  };

  const handleBluetoothPress = () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Bluetooth Connection',
        'Bluetooth is not available on web. Please use the mobile app to connect to your drift box.'
      );
      return;
    }

    if (isBluetoothConnected) {
      Alert.alert(
        'Disconnect Drift Box',
        'Are you sure you want to disconnect from your drift box?',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Disconnect', 
            onPress: () => {
              setIsBluetoothConnected(false);
              Alert.alert('Disconnected', 'Drift box disconnected successfully');
            }
          },
        ]
      );
    } else {
      Alert.alert(
        'Connect Drift Box',
        'Scanning for nearby drift boxes...',
        [
          { 
            text: 'Cancel', 
            style: 'cancel' 
          },
          { 
            text: 'Connect', 
            onPress: () => {
              setIsBluetoothConnected(true);
              Alert.alert('Connected', 'Drift box connected successfully');
            }
          },
        ]
      );
    }
  };

  console.log('Dashboard rendering - 2x3 Grid Layout - timestamp:', Date.now());
  console.log('Features count:', features.length);
  console.log('Card width:', CARD_WIDTH);
  console.log('Screen width:', width);
  console.log('Padding:', padding);
  console.log('Gap:', gap);
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>
            Welcome back,
          </Text>
          <Text style={[styles.username, { color: colors.text }]}>
            {user?.username || 'Driver'}
          </Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            onPress={() => router.push('/(tabs)/profile')} 
            activeOpacity={0.7}
            style={styles.headerButton}
          >
            <User 
              size={28} 
              color={colors.text} 
              strokeWidth={2} 
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleBluetoothPress} activeOpacity={0.7}>
            <Bluetooth 
              size={28} 
              color={isBluetoothConnected ? colors.primary : colors.textSecondary} 
              strokeWidth={2} 
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={[
          styles.scrollContent, 
          { 
            paddingBottom: Math.max(insets.bottom, 16),
            paddingHorizontal: padding, // Use calculated padding for consistency
          }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{totalRuns}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Runs</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: "#FFFFFF" }]}>
              {bestScore > 0 ? bestScore.toLocaleString() : '0'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={2}>
              {bestScoreLabel}
            </Text>
          </View>
        </View>

        <View 
          style={[
            styles.featuresGrid,
            {
              // Force 2-column layout on all platforms
              width: '100%',
              justifyContent: 'flex-start',
            },
            // Debug: Add background color to see if container is visible
            __DEV__ && { minHeight: 200 }
          ]}
        >
          {features.map((feature, index) => {
            // Calculate if this is the last item in a row (every 2nd item, 0-indexed)
            const isLastInRow = (index + 1) % 2 === 0;
            const isLastRow = index >= features.length - (features.length % 2 === 0 ? 2 : 1);
            
            return (
            <TouchableOpacity
              key={feature.id}
              style={[
                styles.featureCard,
                { 
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  width: CARD_WIDTH,
                  height: CARD_WIDTH, // Make cards square - ensures 2x3 grid
                  // Add margin to create gap between cards - ensure 2-column layout
                  marginRight: !isLastInRow ? gap : 0, // Only add right margin if not last in row
                  marginBottom: !isLastRow ? gap : 0, // Only add bottom margin if not last row
                },
              ]}
              onPress={() => handleCardPress(feature)}
              activeOpacity={0.7}
            >
              <View style={styles.featureIcon}>
                {feature.icon}
              </View>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                {feature.title}
              </Text>
              <Text style={[styles.featureSubtitle, { color: colors.textSecondary }]}>
                {feature.subtitle}
              </Text>
              {feature.isPremium && !user?.hasActiveSubscription && (
                <View style={[styles.premiumBadge, { backgroundColor: colors.accent }]}>
                  <Text style={styles.premiumText}>PRO</Text>
                </View>
              )}
              {feature.hasNotification && feature.notificationCount && feature.notificationCount > 0 && (
                <View style={[styles.notificationBadge, { backgroundColor: colors.error }]}>
                  <Text style={styles.notificationText}>
                    {feature.notificationCount > 99 ? '99+' : feature.notificationCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            );
          })}
        </View>

        {!user?.hasActiveSubscription && (
          <TouchableOpacity
            style={[styles.upgradeCard, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/subscription')}
          >
            <Text style={styles.upgradeTitle}>Unlock Full Access</Text>
            <Text style={styles.upgradeSubtitle}>
              Get premium telemetry, scoring, and more
            </Text>
          </TouchableOpacity>
        )}

        {/* Sponsor Footer - Only show if logos exist and are valid */}
        {SPONSOR_LOGOS && SPONSOR_LOGOS.length > 0 && (
          <View style={[styles.sponsorFooter, { backgroundColor: 'transparent', marginTop: 16 }]}>
            <View style={styles.sponsorScrollContainer}>
              <Animated.View
                style={[
                  styles.sponsorScrollContent,
                  {
                    transform: [{ translateX: scrollX }],
                  },
                ]}
              >
                {[...SPONSOR_LOGOS, ...SPONSOR_LOGOS, ...SPONSOR_LOGOS].map((logo, index) => (
                  <View key={`sponsor-${index}`} style={styles.sponsorLogoContainer}>
                    <Image
                      source={{ uri: logo }}
                      style={styles.sponsorLogo}
                      resizeMode="contain"
                      onError={() => console.warn('Failed to load sponsor logo:', logo)}
                    />
                  </View>
                ))}
              </Animated.View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Battle Results Modal - Forced display on app open */}
      <Modal
        visible={showBattleResultsModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          // Don't allow closing without viewing
        }}
      >
        <View style={styles.battleResultsOverlay}>
          <View style={[styles.battleResultsContent, { backgroundColor: colors.surface }]}>
            <View style={styles.battleResultsHeader}>
              <Swords size={32} color={colors.primary} strokeWidth={2} />
              <Text style={[styles.battleResultsTitle, { color: colors.text }]}>
                Battle Results
              </Text>
            </View>

            {battleResult && (
              <>
                <View style={[styles.battleResultsSummary, { backgroundColor: colors.background }]}>
                  <Text style={[styles.battleResultsOpponent, { color: colors.text }]}>
                    vs. {battleResult.challenger_id === user?.id 
                      ? battleResult.opponent?.username 
                      : battleResult.challenger?.username}
                  </Text>
                  <View style={[
                    styles.battleResultsOutcome,
                    { 
                      backgroundColor: battleResult.winner_id === user?.id 
                        ? colors.success + '20' 
                        : colors.error + '20'
                    }
                  ]}>
                    <Text style={[
                      styles.battleResultsOutcomeText,
                      { 
                        color: battleResult.winner_id === user?.id 
                          ? colors.success 
                          : colors.error
                      }
                    ]}>
                      {battleResult.winner_id === user?.id ? '🏆 YOU WON!' : '❌ You Lost'}
                    </Text>
                  </View>
                  <Text style={[styles.battleResultsDate, { color: colors.textSecondary }]}>
                    {new Date(battleResult.created_at).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.battleResultsActions}>
                  <TouchableOpacity
                    style={[styles.battleResultsButton, { backgroundColor: colors.primary }]}
                    onPress={async () => {
                      await markBattleResultsViewed(battleResult.id);
                      setShowBattleResultsModal(false);
                      setBattleResult(null);
                      router.push('/battles');
                    }}
                  >
                    <Swords size={20} color="#FFFFFF" />
                    <Text style={styles.battleResultsButtonText}>Challenge Again</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.battleResultsButton, { backgroundColor: colors.secondary }]}
                    onPress={async () => {
                      try {
                        await Share.share({
                          message: `Check out my battle result! ${battleResult.winner_id === user?.id ? 'I won!' : 'I lost, but it was close!'}`,
                        });
                      } catch (error) {
                        console.error('Share error:', error);
                      }
                    }}
                  >
                    <Share2 size={20} color={colors.text} />
                    <Text style={[styles.battleResultsButtonText, { color: colors.text }]}>Export</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.battleResultsButton, { backgroundColor: colors.background }]}
                    onPress={async () => {
                      await markBattleResultsViewed(battleResult.id);
                      setShowBattleResultsModal(false);
                      setBattleResult(null);
                    }}
                  >
                    <X size={20} color={colors.text} />
                    <Text style={[styles.battleResultsButtonText, { color: colors.text }]}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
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
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  greeting: {
    fontSize: 14,
    fontWeight: '500',
  },
  username: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 4,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerButton: {
    padding: 4,
  },
  scrollContent: {
    // paddingHorizontal is set inline to use calculated padding
    // Ensure full width for grid layout
    width: '100%',
    alignItems: 'stretch', // Ensure children take full width
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
    // Cards use inline marginRight and marginBottom to create consistent 2x3 grid
    // This ensures the layout persists across renders and screen sizes
    alignItems: 'flex-start', // Align items to top
    width: '100%', // Ensure full width to maintain 2-column grid layout
    // Force 2-column layout on all platforms (Android and iOS)
    justifyContent: 'flex-start',
    alignContent: 'flex-start',
  },
  featureCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    position: 'relative',
    // width and height are set inline to ensure 2x3 grid layout persists
    // Cards are square (width = height) to maintain consistent grid
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureIcon: {
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  featureSubtitle: {
    fontSize: 12,
  },
  premiumBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  premiumText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 10,
  },
  notificationText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  upgradeCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  upgradeTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  upgradeSubtitle: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
  sponsorFooter: {
    height: 50, // Reduced height
    borderTopWidth: 0, // Remove border
    overflow: 'hidden',
    marginBottom: 0,
    opacity: 0.7, // Make it more subtle
  },
  sponsorScrollContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  sponsorScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  sponsorLogoContainer: {
    width: 150,
    height: 60,
    marginRight: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sponsorLogo: {
    width: '100%',
    height: '100%',
  },
  battleResultsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  battleResultsContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  battleResultsHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  battleResultsTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 12,
  },
  battleResultsSummary: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  battleResultsOpponent: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  battleResultsOutcome: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  battleResultsOutcomeText: {
    fontSize: 18,
    fontWeight: '800',
  },
  battleResultsDate: {
    fontSize: 12,
  },
  battleResultsActions: {
    width: '100%',
    gap: 12,
  },
  battleResultsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  battleResultsButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
