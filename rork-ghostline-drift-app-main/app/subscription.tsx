import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import Colors from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SubscriptionScreen() {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly');
  const { updateSubscription, theme } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = Colors[theme];

  const handlePurchase = async () => {
    try {
      console.log('Starting subscription purchase...');
      await updateSubscription(true);
      console.log('Subscription purchase successful, navigating to dashboard');
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error('Subscription purchase error:', error);
      Alert.alert(
        'Subscription Error',
        error?.message || 'Failed to activate subscription. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  const features = [
    'Real-time drift telemetry',
    'Video game style drift scoring',
    'GPS route tracking & mapping',
    'Video overlay with live data',
    'Global & friends leaderboards',
    'Battle mode challenges',
    'Team tandem scoring',
    'Unlimited run history',
    'Event discovery & bookmarks',
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            Unlock GHOSTLINE
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Premium drift telemetry for serious drivers
          </Text>
        </View>

        <View style={styles.plansContainer}>
          <TouchableOpacity
            style={[
              styles.planCard,
              { 
                backgroundColor: colors.surface,
                borderColor: selectedPlan === 'monthly' ? colors.primary : colors.border,
              },
              selectedPlan === 'monthly' && styles.selectedPlan,
            ]}
            onPress={() => setSelectedPlan('monthly')}
          >
            <View style={styles.planHeader}>
              <Text style={[styles.planName, { color: colors.text }]}>Monthly</Text>
              {selectedPlan === 'monthly' && (
                <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                  <Check size={16} color="#FFFFFF" strokeWidth={3} />
                </View>
              )}
            </View>
            <Text style={[styles.planPrice, { color: colors.text }]}>$9.99<Text style={[styles.planPeriod, { color: colors.textSecondary }]}>/month</Text></Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.planCard,
              { 
                backgroundColor: colors.surface,
                borderColor: selectedPlan === 'yearly' ? colors.primary : colors.border,
              },
              selectedPlan === 'yearly' && styles.selectedPlan,
            ]}
            onPress={() => setSelectedPlan('yearly')}
          >
            <View style={styles.planHeader}>
              <View>
                <Text style={[styles.planName, { color: colors.text }]}>Yearly</Text>
                <View style={[styles.saveBadge, { backgroundColor: colors.accent }]}>
                  <Text style={styles.saveText}>Save 40%</Text>
                </View>
              </View>
              {selectedPlan === 'yearly' && (
                <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                  <Check size={16} color="#FFFFFF" strokeWidth={3} />
                </View>
              )}
            </View>
            <Text style={[styles.planPrice, { color: colors.text }]}>$59.99<Text style={[styles.planPeriod, { color: colors.textSecondary }]}>/year</Text></Text>
          </TouchableOpacity>
        </View>

        <View style={styles.featuresContainer}>
          <Text style={[styles.featuresTitle, { color: colors.text }]}>
            Everything included:
          </Text>
          {features.map((feature, index) => (
            <View key={index} style={styles.featureRow}>
              <Check size={20} color={colors.primary} strokeWidth={2.5} />
              <Text style={[styles.featureText, { color: colors.text }]}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.purchaseButton, { backgroundColor: colors.primary }]}
          onPress={handlePurchase}
        >
          <Text style={styles.purchaseButtonText}>
            Start Free Trial
          </Text>
          <Text style={styles.purchaseButtonSubtext}>
            7 days free, then {selectedPlan === 'monthly' ? '$9.99/mo' : '$59.99/yr'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>
            Continue with limited features
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  plansContainer: {
    marginBottom: 32,
  },
  planCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    marginBottom: 16,
  },
  selectedPlan: {
    borderWidth: 3,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  planName: {
    fontSize: 20,
    fontWeight: '700',
  },
  planPrice: {
    fontSize: 36,
    fontWeight: '800',
  },
  planPeriod: {
    fontSize: 16,
    fontWeight: '400',
  },
  saveBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 4,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuresContainer: {
    marginBottom: 32,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    flex: 1,
  },
  purchaseButton: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  purchaseButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  purchaseButtonSubtext: {
    color: '#FFFFFF',
    fontSize: 13,
    marginTop: 4,
    opacity: 0.9,
  },
  skipButton: {
    alignItems: 'center',
    padding: 16,
  },
  skipText: {
    fontSize: 14,
  },
});
