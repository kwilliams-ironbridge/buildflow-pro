import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronDown } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'How do I create a new estimate?',
    answer:
      'Go to the Estimates tab and tap the + button in the bottom right. Fill in the customer details, line items, and tap Save. You can send it directly to your client from the estimate detail screen.',
  },
  {
    question: 'Can I convert an estimate to an invoice?',
    answer:
      'Yes — open any approved estimate and tap "Convert to Invoice." The line items and customer info will carry over automatically.',
  },
  {
    question: 'How do I mark a job as complete?',
    answer:
      'Open the job from the Jobs tab, scroll to the bottom, and tap "Mark as Complete." This updates the job status and notifies any linked invoice.',
  },
  {
    question: 'How do I record a payment on an invoice?',
    answer:
      'Open the invoice, tap "Record Payment," enter the amount and payment method, and confirm. The invoice status will update to Paid automatically when the full amount is received.',
  },
  {
    question: 'Can I add photos to a job?',
    answer:
      'Yes — open a job and tap the camera icon to attach before/after photos from your photo library. Photos are saved with the job record.',
  },
  {
    question: 'How do I set up push notifications?',
    answer:
      'Go to More → Notifications and toggle on the alerts you want. You can also set a preferred notification time for daily reminders.',
  },
  {
    question: 'Can I use BuildFlow on multiple devices?',
    answer:
      'Yes — sign in with the same account on any iOS or Android device and your data will sync automatically.',
  },
  {
    question: 'How do I export or share an invoice as a PDF?',
    answer:
      'Open the invoice and tap the Share icon in the top right. You can send it via email, Messages, or save it to Files as a PDF.',
  },
  {
    question: 'What happens if I lose internet connection?',
    answer:
      'BuildFlow works offline. Your changes are saved locally and synced automatically when your connection is restored.',
  },
  {
    question: 'How do I cancel or upgrade my subscription?',
    answer:
      'Go to More → Upgrade to Pro to manage your subscription. To cancel, go to your device\'s Settings → Apple ID → Subscriptions.',
  },
];

interface AccordionItemProps {
  item: FAQItem;
  index: number;
  isLast: boolean;
}

function AccordionItem({ item, index, isLast }: AccordionItemProps) {
  const [expanded, setExpanded] = useState(false);

  function handleToggle() {
    console.log(`[FAQ] Item ${index + 1} toggled — "${item.question}" — expanded: ${!expanded}`);
    setExpanded((prev) => !prev);
  }

  const chevronRotation = expanded ? '180deg' : '0deg';

  return (
    <AnimatedPressable onPress={handleToggle}>
      <View
        style={{
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: COLORS.divider,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 14,
            gap: 12,
          }}
        >
          <Text
            style={{
              flex: 1,
              fontSize: 15,
              fontWeight: '500',
              color: COLORS.text,
              lineHeight: 21,
            }}
          >
            {item.question}
          </Text>
          <View
            style={{
              transform: [{ rotate: chevronRotation }],
            }}
          >
            <ChevronDown
              size={18}
              color={expanded ? COLORS.primary : COLORS.textTertiary}
            />
          </View>
        </View>
        {expanded && (
          <View
            style={{
              paddingHorizontal: 16,
              paddingBottom: 14,
            }}
          >
            <Text
              style={{
                fontSize: 14,
                color: COLORS.textSecondary,
                lineHeight: 21,
              }}
            >
              {item.answer}
            </Text>
          </View>
        )}
      </View>
    </AnimatedPressable>
  );
}

export default function FAQScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function handleBack() {
    console.log('[FAQ] Back button tapped');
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
          FAQ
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
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: COLORS.border,
            overflow: 'hidden',
          }}
        >
          {FAQ_ITEMS.map((item, index) => (
            <AccordionItem
              key={index}
              item={item}
              index={index}
              isLast={index === FAQ_ITEMS.length - 1}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
