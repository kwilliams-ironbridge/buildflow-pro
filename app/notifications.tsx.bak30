import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';

interface ToggleRowProps {
  label: string;
  subtitle: string;
  value: boolean;
  onToggle: (val: boolean) => void;
  isLast?: boolean;
}

function ToggleRow({ label, subtitle, value, onToggle, isLast }: ToggleRowProps) {
  function handleToggle(val: boolean) {
    console.log(`[Notifications] Toggle "${label}" → ${val}`);
    onToggle(val);
  }

  return (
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
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '500', color: COLORS.text, marginBottom: 2 }}>
          {label}
        </Text>
        <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
          {subtitle}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={handleToggle}
        trackColor={{ false: COLORS.border, true: COLORS.primary }}
        thumbColor="#fff"
      />
    </View>
  );
}

interface ChevronRowProps {
  label: string;
  value: string;
  onPress: () => void;
  isLast?: boolean;
}

function ChevronRow({ label, value, onPress, isLast }: ChevronRowProps) {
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
        }}
      >
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: COLORS.text }}>
          {label}
        </Text>
        <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginRight: 6 }}>
          {value}
        </Text>
        <ChevronRight size={16} color={COLORS.textTertiary} />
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

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [jobStartReminder, setJobStartReminder] = useState(true);
  const [dailySummary, setDailySummary] = useState(true);
  const [overdueInvoice, setOverdueInvoice] = useState(true);
  const [estimateApproved, setEstimateApproved] = useState(true);
  const [invoicePaid, setInvoicePaid] = useState(true);
  const [paymentOverdue, setPaymentOverdue] = useState(true);

  function handleBack() {
    console.log('[Notifications] Back button tapped');
    router.back();
  }

  function handleTimePicker() {
    console.log('[Notifications] Morning Brief time picker tapped');
    Alert.alert('Coming Soon', 'Notification time picker coming soon.');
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
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 }}
      >
        <SectionCard title="Job Reminders">
          <ToggleRow
            label="Job Start Reminder"
            subtitle="1 hour before job starts"
            value={jobStartReminder}
            onToggle={setJobStartReminder}
          />
          <ToggleRow
            label="Daily Schedule Summary"
            subtitle="Sent at 7:00 AM each morning"
            value={dailySummary}
            onToggle={setDailySummary}
          />
          <ToggleRow
            label="Overdue Invoice Alerts"
            subtitle="When an invoice passes its due date"
            value={overdueInvoice}
            onToggle={setOverdueInvoice}
            isLast
          />
        </SectionCard>

        <SectionCard title="Estimates & Invoices">
          <ToggleRow
            label="Estimate Approved"
            subtitle="When a client approves an estimate"
            value={estimateApproved}
            onToggle={setEstimateApproved}
          />
          <ToggleRow
            label="Invoice Paid"
            subtitle="When a payment is received"
            value={invoicePaid}
            onToggle={setInvoicePaid}
          />
          <ToggleRow
            label="Payment Overdue"
            subtitle="When a payment is past due"
            value={paymentOverdue}
            onToggle={setPaymentOverdue}
            isLast
          />
        </SectionCard>

        <SectionCard title="Notification Time">
          <ChevronRow
            label="Morning Brief"
            value="7:00 AM"
            onPress={handleTimePicker}
            isLast
          />
        </SectionCard>
      </ScrollView>
    </View>
  );
}
