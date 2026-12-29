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
    question: 'How do I create an estimate, job, or invoice?',
    answer:
      'Tap the orange + button on the Home screen. Pick New Estimate, New Job, New Invoice, or New Customer, fill in the details, and tap Save.',
  },
  {
    question: 'Where do I find my estimates and invoices?',
    answer:
      'Open the More tab. Estimates and Invoices each have their own list there. Customers and Schedule have their own tabs at the bottom.',
  },
  {
    question: 'How do I send an invoice or estimate?',
    answer:
      'Open it and tap Send Invoice or Send Estimate. BuildFlow makes a PDF and opens your share sheet, so you can text it, email it or AirDrop it from your own phone. It is marked as sent once you share it. If you close the sheet, nothing is sent. Tap Send Again to share another copy.',
  },
  {
    question: 'How do I turn a job into an invoice?',
    answer:
      'Open the job and tap Create Invoice. The customer and job details carry over, and you can adjust the line items before you save.',
  },
  {
    question: 'How do I mark a job complete?',
    answer:
      'Open the job and tap Start Job when you begin, then Complete Job when you finish. Tap Log Time on the same screen to record crew hours.',
  },
  {
    question: 'How do I record a payment on an invoice?',
    answer:
      'Open the invoice and tap Record Payment. Enter the amount and confirm. The invoice moves to Paid once the full amount is recorded.',
  },
  {
    question: 'Can I add photos to a job?',
    answer:
      'Yes. Open a job and tap the photo icon to attach before and after photos from your photo library. Photos are saved with the job record on this device.',
  },
  {
    question: 'Where is my data stored?',
    answer:
      'On this device. BuildFlow has no account and no server, so your customer list and invoice history never leave your phone. They are included in your normal iPhone or iPad backup, so a restored device keeps its records.',
  },
  {
    question: 'Can I use BuildFlow on more than one device?',
    answer:
      'Not yet. Because everything is stored on the device, each phone or tablet keeps its own records. There is no sync between devices.',
  },
  {
    question: 'What happens if I lose internet connection?',
    answer:
      'Nothing. BuildFlow works fully offline. The only thing that needs a connection is starting or restoring a subscription.',
  },
  {
    question: 'How do I cancel or change my subscription?',
    answer:
      'Subscriptions are handled by Apple. Open the Settings app, tap your name at the top, then Subscriptions, and choose BuildFlow.',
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
