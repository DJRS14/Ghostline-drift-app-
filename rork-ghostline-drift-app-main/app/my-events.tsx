import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  X,
  Calendar,
  MapPin,
  Share2,
  CheckSquare,
  Square as UncheckedSquare,
  Clock,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getResponsivePadding } from '@/utils/responsive';
import { getBookmarkedEvents } from '@/services/api';
import { createLogger } from '@/utils/logger';

const log = createLogger('MyEvents');

interface BookmarkedEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  description?: string;
}

export default function MyEventsScreen() {
  const { theme, user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];
  const padding = getResponsivePadding(24);

  const [events, setEvents] = useState<BookmarkedEvent[]>([]);
  const [showUpcomingOnly, setShowUpcomingOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setIsLoading(true);
      setError(null);
      log.info('Loading bookmarked events');
      
      // Try to load from API
      try {
        const apiEvents = await getBookmarkedEvents();
        if (apiEvents && apiEvents.length > 0) {
          const formattedEvents: BookmarkedEvent[] = apiEvents.map((event: any) => ({
            id: event.id || event.event_id || '',
            name: event.name || event.event_name || 'Drift Event',
            date: event.date || event.event_date || new Date().toISOString(),
            location: event.location || event.track_location || 'Track Location',
            description: event.description || event.event_description,
          }));
          setEvents(formattedEvents);
          log.info('Events loaded from API', { count: formattedEvents.length });
          return;
        }
      } catch (apiError: any) {
        log.warn('Failed to load events from API, using fallback', apiError);
      }

      // Fallback to mock data from user's bookmarked events
      const mockEvents: BookmarkedEvent[] = user?.bookmarkedEvents?.map((id, index) => ({
        id,
        name: `Drift Event ${index + 1}`,
        date: new Date(Date.now() + index * 7 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Track Location',
        description: 'Event description',
      })) || [];
      setEvents(mockEvents);
      log.info('Using fallback events', { count: mockEvents.length });
    } catch (error: any) {
      log.error('Failed to load events', error);
      setError(error?.message || 'Failed to load events');
    } finally {
      setIsLoading(false);
    }
  };

  const getUpcomingEvents = () => {
    const now = new Date();
    return events
      .filter(event => new Date(event.date) > now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 5);
  };

  const handleShareEvents = async (eventList: BookmarkedEvent[]) => {
    try {
      const eventText = eventList
        .map(event => {
          const date = new Date(event.date).toLocaleDateString();
          return `${event.name}\n${date} - ${event.location}`;
        })
        .join('\n\n');

      await Share.share({
        message: `My GHOSTLINE Events:\n\n${eventText}`,
        title: 'My Events',
      });
    } catch (error: any) {
      Alert.alert('Share Error', error?.message || 'Failed to share events');
    }
  };

  const handleShareToSocial = async (platform: string, eventList: BookmarkedEvent[]) => {
    const eventText = eventList
      .map(event => {
        const date = new Date(event.date).toLocaleDateString();
        return `${event.name} - ${date}`;
      })
      .join(', ');

    try {
      await Share.share({
        message: `Check out my GHOSTLINE events: ${eventText}`,
        title: 'My Events',
        ...(platform === 'whatsapp' && { url: `whatsapp://send?text=${encodeURIComponent(eventText)}` }),
      });
    } catch (error: any) {
      Alert.alert('Share Error', error?.message || 'Failed to share');
    }
  };

  const displayEvents = showUpcomingOnly ? getUpcomingEvents() : events;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16, paddingHorizontal: padding }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Events</Text>
        <TouchableOpacity
          onPress={() => handleShareEvents(displayEvents)}
          disabled={displayEvents.length === 0}
        >
          <Share2 size={24} color={displayEvents.length === 0 ? colors.textSecondary : colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 16, paddingHorizontal: padding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Filter Toggle */}
        <View style={[styles.filterCard, { backgroundColor: colors.surface }]}>
          <TouchableOpacity
            style={styles.filterRow}
            onPress={() => setShowUpcomingOnly(!showUpcomingOnly)}
          >
            {showUpcomingOnly ? (
              <CheckSquare size={24} color={colors.primary} />
            ) : (
              <UncheckedSquare size={24} color={colors.textSecondary} />
            )}
            <Text style={[styles.filterText, { color: colors.text }]}>
              Upcoming Events (Next 5)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Events List */}
        {isLoading ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Calendar size={64} color={colors.textSecondary} strokeWidth={1.5} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Loading Events...</Text>
          </View>
        ) : error ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Calendar size={64} color={colors.error} strokeWidth={1.5} />
            <Text style={[styles.emptyTitle, { color: colors.error }]}>{error}</Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={loadEvents}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : displayEvents.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Calendar size={64} color={colors.textSecondary} strokeWidth={1.5} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Events Yet</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {showUpcomingOnly 
                ? 'No upcoming events in the next 5'
                : 'Bookmark events from GHOSTLINE CLUB to see them here'}
            </Text>
          </View>
        ) : (
          <>
            {displayEvents.map((event) => (
              <View key={event.id} style={[styles.eventCard, { backgroundColor: colors.surface }]}>
                <View style={styles.eventHeader}>
                  <Calendar size={24} color={colors.primary} />
                  <Text style={[styles.eventName, { color: colors.text }]}>{event.name}</Text>
                </View>
                <View style={styles.eventDetails}>
                  <View style={styles.eventDetailRow}>
                    <Clock size={16} color={colors.textSecondary} />
                    <Text style={[styles.eventDetailText, { color: colors.textSecondary }]}>
                      {new Date(event.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </Text>
                  </View>
                  <View style={styles.eventDetailRow}>
                    <MapPin size={16} color={colors.textSecondary} />
                    <Text style={[styles.eventDetailText, { color: colors.textSecondary }]}>
                      {event.location}
                    </Text>
                  </View>
                </View>
                {event.description && (
                  <Text style={[styles.eventDescription, { color: colors.textSecondary }]}>
                    {event.description}
                  </Text>
                )}
              </View>
            ))}

            {/* Share Options */}
            <View style={[styles.shareSection, { backgroundColor: colors.surface }]}>
              <Text style={[styles.shareSectionTitle, { color: colors.text }]}>Share Events</Text>
              <View style={styles.shareButtons}>
                <TouchableOpacity
                  style={[styles.shareButton, { backgroundColor: colors.primary }]}
                  onPress={() => handleShareEvents(displayEvents)}
                >
                  <Share2 size={20} color="#FFFFFF" />
                  <Text style={styles.shareButtonText}>Share List</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.shareButton, { backgroundColor: colors.secondary }]}
                  onPress={() => handleShareToSocial('whatsapp', displayEvents)}
                >
                  <Text style={[styles.shareButtonText, { color: colors.text }]}>SMS</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.shareNote, { color: colors.textSecondary }]}>
                Note: Full social sharing (Instagram Stories, Snapchat, Facebook, Messenger) requires additional setup
              </Text>
            </View>
          </>
        )}
      </ScrollView>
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
    paddingTop: 16,
  },
  filterCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    padding: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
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
  eventCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  eventName: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  eventDetails: {
    gap: 8,
  },
  eventDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eventDetailText: {
    fontSize: 14,
  },
  eventDescription: {
    fontSize: 13,
    marginTop: 8,
    lineHeight: 18,
  },
  shareSection: {
    padding: 20,
    borderRadius: 16,
    marginTop: 16,
  },
  shareSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  shareButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  shareButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  shareNote: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});







