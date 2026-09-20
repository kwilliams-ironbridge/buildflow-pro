import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Star } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { appVersionLabel } from '@/utils/appVersion';
import { AnimatedPressable } from '@/components/AnimatedPressable';

interface ActionRowProps {
  label: string;
  onPress: () => void;
  isLast?: boolean;
  rightContent?: React.ReactNode;
  icon?: React.ReactNode;
}

function ActionRow({ label, onPress, isLast, rightContent, icon }: ActionRowProps) {
  const right = rightContent ?? <ChevronRight size={16} color={COLORS.textTertiary} />;

  return (
    <AnimatedPressable onPress={onPress}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 18,
          minHeight: 48,
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: COLORS.divider,
          gap: 12,
        }}
      >
        {icon && (
          <View style={{ width: 20, alignItems: 'center' }}>
            {icon}
          </View>
        )}
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: COLORS.text }}>
          {label}
        </Text>
        {right}
      </View>
    </AnimatedPressable>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 24 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: COLORS.textSecondary,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          marginBottom: 8,
          paddingHorizontal: 4,
        }}
      >
        {title}
      </Text>
      <View
        style={{
          backgroundColor: COLORS.surface,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: COLORS.border,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function HelpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function handleBack() {
    console.log('[Help] Back button tapped');
    router.back();
  }

  function handleFAQ() {
    console.log('[Help] FAQ tapped');
    router.push('/faq');
  }

  async function handleContactSupport() {
    console.log('[Help] Contact Support tapped');
    const url = 'mailto:support@buildflow.app?subject=BuildFlow%20Support';
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      Linking.openURL(url);
    } else {
      Alert.alert(
        'Contact Support',
        'Email us at support@buildflow.app and we\'ll get back to you as soon as possible.',
      );
    }
  }

  async function handleReportBug() {
    console.log('[Help] Report a Bug tapped');
    const url = 'mailto:support@buildflow.app?subject=Bug%20Report%20-%20BuildFlow&body=Describe%20the%20bug%3A%0A%0ASteps%20to%20reproduce%3A%0A%0ADevice%2FOS%3A';
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      Linking.openURL(url);
    } else {
      Alert.alert(
        'Report a Bug',
        'Email your bug report to support@buildflow.app. Please include steps to reproduce and your device/OS version.',
      );
    }
  }

  function handlePrivacyPolicy() {
    console.log('[Help] Privacy Policy tapped');
    router.push('/privacy');
  }

  function handleTerms() {
    console.log('[Help] Terms of Service tapped');
    router.push('/terms');
  }

  async function handleRate() {
    console.log('[Help] Rate BuildFlow tapped');
    const url = 'https://apps.apple.com/app/buildflow/id6746788198?action=write-review';
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      Linking.openURL(url);
    } else {
      Alert.alert('Thank you!', 'Search for BuildFlow in the App Store to leave a review.');
    }
  }

  const appVersionText = appVersionLabel();

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Header */}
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
          Help & Support
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 }}
      >
        <SectionCard title="Get Help">
          <ActionRow label="FAQ" onPress={handleFAQ} />
          <ActionRow label="Contact Support" onPress={handleContactSupport} />
          <ActionRow label="Report a Bug" onPress={handleReportBug} isLast />
        </SectionCard>

        <SectionCard title="About">
          <ActionRow label="Privacy Policy" onPress={handlePrivacyPolicy} />
          <ActionRow label="Terms of Service" onPress={handleTerms} />
          <ActionRow
            label="App Version"
            // audit-ok: a display-only row, there is nothing to open
            onPress={() => {}}
            isLast
            rightContent={
              <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                {appVersionText}
              </Text>
            }
          />
        </SectionCard>

        <SectionCard title="Feedback">
          <ActionRow
            label="Rate BuildFlow"
            onPress={handleRate}
            isLast
            icon={<Star size={16} color={COLORS.warning} fill={COLORS.warning} />}
          />
        </SectionCard>
      </ScrollView>
    </View>
  );
}
