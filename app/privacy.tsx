import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';

interface SectionProps {
  heading: string;
  body: string;
}

function Section({ heading, body }: SectionProps) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: '700',
          color: COLORS.text,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          marginBottom: 6,
        }}
      >
        {heading}
      </Text>
      <Text
        style={{
          fontSize: 15,
          color: COLORS.textSecondary,
          lineHeight: 23,
        }}
      >
        {body}
      </Text>
    </View>
  );
}

export default function PrivacyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function handleBack() {
    console.log('[Privacy] Back button tapped');
    router.back();
  }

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
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: COLORS.surfaceSecondary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={18} color={COLORS.text} />
          </View>
        </AnimatedPressable>
        <Text
          style={{
            fontSize: 18,
            fontWeight: '700',
            color: COLORS.text,
            letterSpacing: -0.3,
          }}
        >
          Privacy Policy
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 40,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            color: COLORS.textTertiary,
            marginBottom: 24,
          }}
        >
          Last updated: July 1, 2026
        </Text>

        <Text
          style={{
            fontSize: 15,
            color: COLORS.textSecondary,
            lineHeight: 23,
            marginBottom: 24,
          }}
        >
          BuildFlow ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information about you when you use our mobile application.
        </Text>

        <Section
          heading="Information We Collect"
          body="We collect information you provide directly, such as your name, business name, email address, and the job, estimate, and invoice data you enter into the app. We also collect usage data automatically, including device type, operating system version, app version, and crash reports to help us improve the app."
        />

        <Section
          heading="How We Use Your Information"
          body="We use your information to provide and improve the BuildFlow service, send you notifications you have opted into, respond to your support requests, and comply with legal obligations. We do not sell your personal information to third parties."
        />

        <Section
          heading="Data Storage and Security"
          body="Your data is stored securely using industry-standard encryption in transit and at rest. We retain your data for as long as your account is active or as needed to provide services."
        />

        <Section
          heading="Third-Party Services"
          body="BuildFlow uses third-party services including RevenueCat (subscription management) and Expo (app infrastructure). These services have their own privacy policies and may collect data as described in their respective policies."
        />

        <Section
          heading="Your Rights"
          body="You may request access to, correction of, or deletion of your personal data at any time by contacting us at privacy@buildflow.app. You may also opt out of marketing communications at any time."
        />

        <Section
          heading="Children's Privacy"
          body="BuildFlow is not directed to children under 13. We do not knowingly collect personal information from children under 13."
        />

        <Section
          heading="Changes to This Policy"
          body="We may update this Privacy Policy from time to time. We will notify you of significant changes by posting a notice in the app or sending an email to the address associated with your account."
        />

        <Section
          heading="Contact Us"
          body="If you have questions about this Privacy Policy, contact us at privacy@buildflow.app."
        />
      </ScrollView>
    </View>
  );
}
