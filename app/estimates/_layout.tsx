import { Stack } from 'expo-router';
import { HeaderBackButton } from '@/components/HeaderBackButton';

// These screens are pushed from a tab, so each one is the FIRST screen inside
// this stack and gets no automatic back chevron. headerLeft supplies one.
export default function EstimatesStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerTransparent: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: 'transparent' },
        headerBlurEffect: 'none',
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen
        name="[id]"
        options={{
          headerLargeTitle: false,
          headerLeft: () => <HeaderBackButton />,
        }}
      />
      <Stack.Screen
        name="new"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [1.0],
          contentStyle: { backgroundColor: 'transparent' },
          title: 'New Estimate',
        }}
      />
      <Stack.Screen
        name="list"
        options={{
          title: 'Estimates',
          headerLargeTitle: true,
          headerLeft: () => <HeaderBackButton />,
        }}
      />
    </Stack>
  );
}
