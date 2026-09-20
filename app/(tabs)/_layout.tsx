import React from 'react';
import { View } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import FloatingTabBar from '@/components/FloatingTabBar';
import { COLORS } from '@/constants/Colors';
import { StartOnHome } from '@/components/StartOnHome';

const TABS = [
  { name: '(home)', route: '/(tabs)/(home)' as const, icon: 'home' as const, label: 'Home' },
  { name: '(customers)', route: '/(tabs)/(customers)' as const, icon: 'group' as const, label: 'Customers' },
  { name: '(schedule)', route: '/(tabs)/(schedule)' as const, icon: 'calendar-month' as const, label: 'Schedule' },
  { name: '(more)', route: '/(tabs)/(more)' as const, icon: 'menu' as const, label: 'More' },
];

// Land on Home, not whichever group sorts first. Without this, the tab
// navigator's initial route is decided by route order rather than intent,
// which is how a cold launch ended up on Customers.
export const unstable_settings = {
  initialRouteName: '(home)',
};

export default function TabLayout() {

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <StartOnHome />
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
