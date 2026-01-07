import { Tabs } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import Colors from "@/constants/colors";
import { Home, User, Radio, Users } from "lucide-react-native";

export default function TabLayout() {
  const { theme, user } = useAuth();
  const colors = Colors[theme];

  // Get status color indicator
  const getStatusColor = () => {
    if (!user?.current_status) return null;
    switch (user.current_status) {
      case 'drifting':
        return colors.primary;
      case 'event_selection':
        return colors.accent || colors.primary;
      default:
        return colors.textSecondary;
    }
  };

  const statusColor = getStatusColor();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="status"
        options={{
          title: "Status",
          tabBarIcon: ({ color, size }) => (
            <View style={{ position: 'relative' }}>
              <Radio size={size} color={color} strokeWidth={2} />
              {statusColor && (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: statusColor,
                    borderWidth: 1,
                    borderColor: colors.surface,
                  }}
                />
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: "Friends",
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} strokeWidth={2} />,
          href: null, // Hide from tab bar, accessible via home screen card
        }}
      />
    </Tabs>
  );
}
