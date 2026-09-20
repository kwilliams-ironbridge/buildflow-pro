import React from 'react';
import { View, Text, ScrollView, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Bell } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';

/**
 * This screen used to show six notification toggles, all defaulted to on, with
 * subtitles like "Sent at 7:00 AM each morning". Nothing was ever scheduled:
 * the app does not include a notifications module at all, and the switch state
 * was local component state that vanished on unmount.
 *
 * Advertising a feature that does not exist is an App Review rejection and a
 * broken promise to a paying customer. Until notifications are actually built,
 * this screen says plainly where things stand.
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function handleBack() {
    router.back();
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 16,
          backgroundColor: COLORS.surface,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <AnimatedPressable onPress={handleBack}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              backgroundColor: COLORS.surfaceSecondary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={18} color={COLORS.text} />
          </View>
        </AnimatedPressable>
        <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, letterSpacing: -0.3 }}>
          Notifications
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 32, paddingBottom: 40 }}
      >
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: COLORS.border,
            padding: 24,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: COLORS.primaryMuted,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <Bell size={26} color={COLORS.primary} />
          </View>

          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: COLORS.text,
              marginBottom: 8,
              textAlign: 'center',
            }}
          >
            Not available yet
          </Text>

          <Text
            style={{
              fontSize: 15,
              lineHeight: 22,
              color: COLORS.textSecondary,
              textAlign: 'center',
            }}
          >
            BuildFlow does not send notifications yet. Job reminders, overdue
            invoice alerts, and a daily schedule summary are on the way.
          </Text>
        </View>

        <View style={{ marginTop: 24, paddingHorizontal: 4 }}>
          <Text style={{ fontSize: 14, lineHeight: 21, color: COLORS.textSecondary }}>
            In the meantime, your Home screen shows today's jobs and anything
            still owed, and the Schedule tab shows the week ahead.
          </Text>
        </View>

        <AnimatedPressable
          onPress={() => Linking.openURL('mailto:support@buildflow.app?subject=Notifications')}
        >
          <View style={{ marginTop: 20, paddingHorizontal: 4 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.primary }}>
              Tell us which alerts you want most
            </Text>
          </View>
        </AnimatedPressable>
      </ScrollView>
    </View>
  );
}
