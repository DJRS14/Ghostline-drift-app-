import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";
import ErrorBoundary from "@/components/ErrorBoundary";
import OfflineBanner from "@/components/OfflineBanner";
import { ToastProvider } from "@/contexts/ToastContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isLoading, theme } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const currentTheme = (theme || 'dark') as 'light' | 'dark';
  const colors = Colors[currentTheme];

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(tabs)';
    const currentRoute = segments[0];
    
    // List of allowed routes that users can navigate to (outside of tabs)
    const allowedRoutes = ['login', 'subscription', 'telemetry', 'scoring', 'camera', 'leaderboards', 'history', 'battles', 'tandems', 'tandem-results', 'team-tandem', 'team-results', 'sightlap', 'run-detail', 'friend-profile', 'car-build', 'my-events', 'invite-drivers'];

    if (!user && inAuthGroup) {
      // User not logged in but trying to access tabs - redirect to login
      router.replace('/login');
    } else if (user && !user.hasActiveSubscription && currentRoute === '(tabs)' && segments.length === 1) {
      // Free user accessing home screen - show subscription page
      router.replace('/subscription');
    } else if (user && !inAuthGroup && !allowedRoutes.includes(currentRoute)) {
      // User is logged in but on an invalid/unknown route - redirect to tabs
      router.replace('/(tabs)');
    }
    // If user is on an allowed route (like /scoring, /telemetry, etc.), allow it
  }, [user, isLoading, segments, router]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  return (
    <>
      <OfflineBanner />
      <Stack 
        screenOptions={{ 
          headerShown: true,
          headerBackTitle: '',
          headerBackVisible: true,
          headerStyle: { 
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 18,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
      {/* Auth screens - no header */}
      <Stack.Screen 
        name="login" 
        options={{ 
          headerShown: false,
          animation: 'fade',
        }}
      />
      
      {/* Subscription - no header for startup */}
      <Stack.Screen 
        name="subscription" 
        options={{ 
          title: 'Subscription',
          headerShown: false,
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      {/* Tabs - no header (handled by tab bar) */}
      <Stack.Screen 
        name="(tabs)" 
        options={{ 
          headerShown: false,
        }}
      />
      
      {/* Feature screens - all have back buttons */}
      <Stack.Screen 
        name="telemetry" 
        options={{ 
          title: 'Live Telemetry',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="scoring" 
        options={{ 
          title: 'Drift Scoring',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="camera" 
        options={{ 
          title: 'Camera Overlay',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="leaderboards" 
        options={{ 
          title: 'Leaderboards',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="history" 
        options={{ 
          title: 'Run History',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="battles" 
        options={{ 
          title: 'Battles',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="tandems" 
        options={{ 
          title: 'Tandem Challenges',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="tandem-results" 
        options={{ 
          title: 'Tandem Results',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="team-tandem" 
        options={{ 
          title: 'Team Tandem',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="team-results" 
        options={{ 
          title: 'Team Results',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      
      <Stack.Screen 
        name="sightlap" 
        options={{ 
          title: 'Sight Lap',
          headerBackTitle: '',
          presentation: 'card',
        }}
      />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <AuthProvider>
            <ToastProvider>
              <ErrorBoundary>
                <RootLayoutNav />
              </ErrorBoundary>
            </ToastProvider>
          </AuthProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
