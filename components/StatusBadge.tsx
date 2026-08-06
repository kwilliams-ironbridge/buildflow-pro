import React from 'react';
import { View, Text } from 'react-native';
import { COLORS } from '@/constants/Colors';

type Status =
  | 'draft'
  | 'sent'
  | 'approved'
  | 'declined'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'paid'
  | 'overdue';

interface StatusBadgeProps {
  status: Status;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<Status, { label: string; bg: string; color: string }> = {
  draft: { label: 'Draft', bg: COLORS.grayMuted, color: COLORS.gray },
  sent: { label: 'Sent', bg: COLORS.primaryMuted, color: COLORS.primary },
  approved: { label: 'Approved', bg: COLORS.successMuted, color: COLORS.success },
  declined: { label: 'Declined', bg: COLORS.dangerMuted, color: COLORS.danger },
  scheduled: { label: 'Scheduled', bg: COLORS.blueMuted, color: COLORS.blue },
  in_progress: { label: 'In Progress', bg: COLORS.warningMuted, color: COLORS.warning },
  completed: { label: 'Completed', bg: COLORS.successMuted, color: COLORS.success },
  cancelled: { label: 'Cancelled', bg: COLORS.grayMuted, color: COLORS.gray },
  paid: { label: 'Paid', bg: COLORS.successMuted, color: COLORS.success },
  overdue: { label: 'Overdue', bg: COLORS.dangerMuted, color: COLORS.danger },
};

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  const fontSize = size === 'md' ? 13 : 11;
  const paddingH = size === 'md' ? 10 : 8;
  const paddingV = size === 'md' ? 4 : 3;

  return (
    <View
      style={{
        backgroundColor: config.bg,
        borderRadius: 6,
        paddingHorizontal: paddingH,
        paddingVertical: paddingV,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          fontSize,
          fontWeight: '600',
          color: config.color,
          letterSpacing: 0.2,
        }}
      >
        {config.label}
      </Text>
    </View>
  );
}
