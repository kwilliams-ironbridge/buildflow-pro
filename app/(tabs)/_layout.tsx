import React from 'react';
import { View } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import FloatingTabBar from '@/components/FloatingTabBar';
import { COLORS } from '@/constants/Colors';
import { useSubscriptionGuard } from "@/hooks/useSubscriptionGuard";

const TABS = [
  { name: '(home)', route: '/(tabs)/(home)' as const, icon: 'home' as const, label: 'Home' },
  { name: '(customers)', route: '/(tabs)/(customers)' as const, icon: 'group' as const, label: 'Customers' },
  { name: '(schedule)', route: '/(tabs)/(schedule)' as const, icon: 'calendar-month' as const, label: 'Schedule' },
  { name: '(more)', route: '/(tabs)/(more)' as const, icon: 'menu' as const, label: 'More' },
];

export default function TabLayout() {
  useSubscriptionGuard();

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}
      >
        <Stack.Screen name="(home)" />
        <Stack.Screen name="(customers)" />
        <Stack.Screen name="(schedule)" />
        <Stack.Screen name="(more)" />
      </Stack>
      <FloatingTabBar tabs={TABS} containerWidth={340} />
    </View>
  );
}
