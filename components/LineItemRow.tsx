import React from 'react';
import { View, Text } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { LineItem } from '@/utils/api';

interface LineItemRowProps {
  item: LineItem;
}

const TYPE_COLORS: Record<LineItem['type'], { bg: string; color: string }> = {
  labor: { bg: COLORS.blueMuted, color: COLORS.blue },
  material: { bg: COLORS.primaryMuted, color: COLORS.primary },
  other: { bg: COLORS.grayMuted, color: COLORS.gray },
};

const TYPE_LABELS: Record<LineItem['type'], string> = {
  labor: 'Labor',
  material: 'Material',
  other: 'Other',
};

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function LineItemRow({ item }: LineItemRowProps) {
  const typeStyle = TYPE_COLORS[item.type] || TYPE_COLORS.other;
  const typeLabel = TYPE_LABELS[item.type] || 'Other';
  const qtyDisplay = item.quantity + ' × ' + formatCurrency(item.unit_price);
  const totalDisplay = formatCurrency(item.total);

  return (
    <View
      style={{
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.divider,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 15, fontWeight: '500', color: COLORS.text, lineHeight: 20 }} numberOfLines={2}>
            {item.description}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: typeStyle.bg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: typeStyle.color }}>{typeLabel}</Text>
            </View>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{qtyDisplay}</Text>
          </View>
        </View>
        <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, fontVariant: ['tabular-nums'] }}>
          {totalDisplay}
        </Text>
      </View>
    </View>
  );
}
