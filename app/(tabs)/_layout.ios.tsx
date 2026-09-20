import React from 'react';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';
import { useSubscriptionGuard } from '@/hooks/useSubscriptionGuard';
import { StartOnHome } from '@/components/StartOnHome';

// Land on Home, not whichever group sorts first. Without this, the tab
// navigator's initial route is decided by route order rather than intent,
// which is how a cold launch ended up on Customers.
export const unstable_settings = {
  initialRouteName: '(home)',
};

export default function TabLayout() {
  useSubscriptionGuard();

  return (
    // StartOnHome sits OUTSIDE NativeTabs on purpose: the navigator only accepts
    // Trigger children and silently drops anything else.
    <>
      <StartOnHome />
      <NativeTabs>
        <NativeTabs.Trigger name="(home)">
          <Icon sf="house.fill" />
          <Label>Home</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(customers)">
          <Icon sf="person.2.fill" />
          <Label>Customers</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(schedule)">
          <Icon sf="calendar" />
          <Label>Schedule</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(more)">
          <Icon sf="line.3.horizontal" />
          <Label>More</Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
