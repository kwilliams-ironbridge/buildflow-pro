import { Stack } from 'expo-router';

export default function InvoicesStackLayout() {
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
      <Stack.Screen name="[id]" options={{ headerLargeTitle: false }} />
      <Stack.Screen
        name="new"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [1.0],
          contentStyle: { backgroundColor: 'transparent' },
          title: 'New Invoice',
        }}
      />
      <Stack.Screen name="list" options={{ title: 'Invoices', headerLargeTitle: true }} />
    </Stack>
  );
}
