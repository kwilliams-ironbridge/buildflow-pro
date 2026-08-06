import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';

interface SectionProps {
  number: string;
  heading: string;
  body: string;
}

function Section({ number, heading, body }: SectionProps) {
  const headingText = number + '. ' + heading.toUpperCase();

  return (
    <View style={{ marginBottom: 20 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: '700',
          color: COLORS.text,
          letterSpacing: 0.4,
          marginBottom: 6,
        }}
      >
        {headingText}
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

export default function TermsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function handleBack() {
    console.log('[Terms] Back button tapped');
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
          Terms of Service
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
          Please read these Terms of Service ("Terms") carefully before using BuildFlow. By using the app, you agree to be bound by these Terms.
        </Text>

        <Section
          number="1"
          heading="Use of the Service"
          body="BuildFlow is a mobile application designed to help contractors and tradespeople manage jobs, estimates, and invoices. You must be at least 18 years old to use the app. You are responsible for maintaining the confidentiality of your account credentials."
        />

        <Section
          number="2"
          heading="Subscription and Billing"
          body="BuildFlow offers a subscription-based Pro plan. Subscriptions are billed through the Apple App Store. Your subscription will automatically renew unless cancelled at least 24 hours before the end of the current billing period. You can manage or cancel your subscription in your App Store account settings."
        />

        <Section
          number="3"
          heading="Acceptable Use"
          body="You agree not to use BuildFlow for any unlawful purpose, to upload malicious content, to attempt to gain unauthorized access to our systems, or to interfere with other users' use of the service."
        />

        <Section
          number="4"
          heading="Intellectual Property"
          body="All content, features, and functionality of BuildFlow — including but not limited to text, graphics, logos, and software — are owned by BuildFlow and protected by applicable intellectual property laws."
        />

        <Section
          number="5"
          heading="Data and Privacy"
          body="Your use of BuildFlow is also governed by our Privacy Policy, which is incorporated into these Terms by reference."
        />

        <Section
          number="6"
          heading="Disclaimer of Warranties"
          body='BuildFlow is provided "as is" without warranties of any kind, either express or implied. We do not warrant that the app will be error-free or uninterrupted.'
        />

        <Section
          number="7"
          heading="Limitation of Liability"
          body="To the fullest extent permitted by law, BuildFlow shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the app."
        />

        <Section
          number="8"
          heading="Termination"
          body="We reserve the right to suspend or terminate your account at any time for violation of these Terms or for any other reason at our sole discretion."
        />

        <Section
          number="9"
          heading="Changes to Terms"
          body="We may modify these Terms at any time. Continued use of the app after changes constitutes acceptance of the new Terms."
        />

        <Section
          number="10"
          heading="Contact"
          body="For questions about these Terms, contact us at legal@buildflow.app."
        />
      </ScrollView>
    </View>
  );
}
