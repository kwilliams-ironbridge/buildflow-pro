import { Stack } from 'expo-router';

/**
 * Every screen in this app draws its own title in the body, the way Home
 * always has. The Stack underneath was ALSO drawing a native header with the
 * same title, so Customers, Schedule and More each showed the word twice, once
 * small at the top and once large below it. It is on the live App Store
 * screenshots. Hiding the native header leaves exactly one title.
 *
 * With no header there is no navigation bar for contentInsetAdjustmentBehavior
 * to measure, so "automatic" would add the safe area a second time on top of
 * the explicit insets.top padding each screen already applies. The lists say
 * "never" for that reason.
 */
export default function CustomersLayout() {
  return (
    <Stack
      screenOptions={{
        headerTransparent: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: 'transparent' },
        headerBlurEffect: 'none',
        headerLargeTitle: true,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Customers', headerShown: false }} />
    </Stack>
  );
}
