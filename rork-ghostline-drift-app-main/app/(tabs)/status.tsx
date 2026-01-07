import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { 
  X, 
  Radio, 
  MapPin, 
  Circle,
  Zap,
  Clock,
  Check,
} from 'lucide-react-native';
import { getResponsivePadding, getResponsiveFontSize } from '@/utils/responsive';
import { updateProfile } from '@/services/api';
import { createLogger } from '@/utils/logger';

const log = createLogger('Status');
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type StatusType = 'drifting' | 'event_selection';

interface StatusOption {
  id: StatusType;
  label: string;
  description: string;
  icon: React.ComponentType<any>;
  color: string;
}

export default function StatusScreen() {
  const { theme, user, refreshUser } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const [selectedStatus, setSelectedStatus] = useState<StatusType | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [slideAnim] = useState(new Animated.Value(SCREEN_HEIGHT));
  const [showModal, setShowModal] = useState(false);
  
  // Load current status from profile on mount
  useEffect(() => {
    if (user?.current_status) {
      setSelectedStatus(user.current_status as StatusType);
    }
    if (user?.current_event_id) {
      setSelectedEvent(user.current_event_id);
    }
  }, [user]);

  // Show modal when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      setShowModal(true);
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
      return () => {
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 200,
          useNativeDriver: true,
        }).start();
      };
    }, [slideAnim])
  );

  const statusOptions: StatusOption[] = [
    { 
      id: 'drifting', 
      label: 'Drifting', 
      description: 'Currently on track',
      icon: Radio,
      color: colors.primary,
    },
    { 
      id: 'event_selection', 
      label: 'Select event', 
      description: 'Choosing an event',
      icon: MapPin,
      color: colors.accent || colors.primary,
    },
  ];

  const eventOptions = [
    { id: 'event1', label: 'Local Track Day', icon: MapPin },
    { id: 'event2', label: 'Regional Championship', icon: MapPin },
    { id: 'event3', label: 'Night Drift Session', icon: MapPin },
    // Events will be populated from GHOSTLINE CLUB integration
  ];

  const handleStatusSelect = async (statusId: StatusType) => {
    if (isUpdating) return;
    
    setSelectedStatus(statusId);
    setIsUpdating(true);
    
    try {
      log.info('Updating user status', { statusId });
      
      // If event_selection, keep current event or set to first event
      const eventId = statusId === 'event_selection' 
        ? (selectedEvent || eventOptions[0]?.id)
        : undefined;
      
      await updateProfile({ 
        current_status: statusId,
        current_event_id: eventId,
      });
      
      // Refresh user data
      await refreshUser();
      
      log.info('Status updated successfully', { statusId });
      
      // Show success feedback
      Alert.alert(
        'Status Updated', 
        `Your status has been set to: ${statusOptions.find(s => s.id === statusId)?.label}`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      log.error('Failed to update status', error);
      Alert.alert('Error', error?.message || 'Failed to update status. Please try again.');
      // Revert selection on error
      setSelectedStatus(user?.current_status as StatusType || null);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEventSelect = async (eventId: string) => {
    if (isUpdating) return;
    
    setSelectedEvent(eventId);
    setIsUpdating(true);
    
    try {
      log.info('Updating user event', { eventId });
      
      // Update status to event_selection when event is selected
      await updateProfile({ 
        current_status: 'event_selection',
        current_event_id: eventId,
      });
      
      // Refresh user data
      await refreshUser();
      
      log.info('Event updated successfully', { eventId });
      
      Alert.alert(
        'Event Selected', 
        'Event selection has been saved and will sync with GHOSTLINE CLUB',
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      log.error('Failed to update event', error);
      Alert.alert('Error', error?.message || 'Failed to update event. Please try again.');
      // Revert selection on error
      setSelectedEvent(user?.current_event_id || null);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setShowModal(false);
      router.back();
    });
  };

  return (
    <Modal
      visible={showModal}
      transparent={true}
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity 
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />
        <Animated.View
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.surface,
              paddingBottom: insets.bottom + 16,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Handle bar */}
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Set Your Status</Text>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={24} color={colors.text} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Status Options */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Status</Text>
              <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
                Let others know what you're up to
              </Text>
              {statusOptions.map((status) => {
                const Icon = status.icon;
                const isSelected = selectedStatus === status.id;
                return (
                  <TouchableOpacity
                    key={status.id}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: isSelected ? status.color : colors.background,
                        borderColor: isSelected ? status.color : colors.border,
                        opacity: isUpdating ? 0.6 : 1,
                      },
                    ]}
                    onPress={() => handleStatusSelect(status.id)}
                    disabled={isUpdating}
                  >
                    <View style={styles.optionIconContainer}>
                      <Icon
                        size={24}
                        color={isSelected ? '#FFFFFF' : status.color}
                        strokeWidth={2}
                        fill={isSelected ? '#FFFFFF' : 'none'}
                      />
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: isSelected ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {status.label}
                      </Text>
                      <Text
                        style={[
                          styles.optionDescription,
                          { color: isSelected ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
                        ]}
                      >
                        {status.description}
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={styles.checkmark}>
                        <Check size={20} color={status.color} strokeWidth={3} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Event Selection - Only show if event_selection is selected */}
            {selectedStatus === 'event_selection' && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Event</Text>
                <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
                  Choose the event you're attending
                </Text>
                {eventOptions.map((event) => {
                  const Icon = event.icon;
                  const isSelected = selectedEvent === event.id;
                  return (
                    <TouchableOpacity
                      key={event.id}
                      style={[
                        styles.optionCard,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.background,
                          borderColor: isSelected ? colors.primary : colors.border,
                          opacity: isUpdating ? 0.6 : 1,
                        },
                      ]}
                      onPress={() => handleEventSelect(event.id)}
                      disabled={isUpdating}
                    >
                      <Icon
                        size={24}
                        color={isSelected ? '#FFFFFF' : colors.text}
                        strokeWidth={2}
                      />
                      <View style={styles.optionTextContainer}>
                        <Text
                          style={[
                            styles.optionLabel,
                            { color: isSelected ? '#FFFFFF' : colors.text },
                          ]}
                        >
                          {event.label}
                        </Text>
                      </View>
                      {isSelected && (
                        <View style={styles.checkmark}>
                          <Check size={20} color={colors.primary} strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Events will sync with GHOSTLINE CLUB and drift maps for auto-fill
                </Text>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.85,
    paddingTop: 8,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 12,
    gap: 12,
  },
  optionIconContainer: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 12,
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
});
