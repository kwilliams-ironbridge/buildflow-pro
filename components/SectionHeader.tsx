import React from 'react';
import { View, Text } from 'react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  count?: number;
}

export function SectionHeader({ title, actionLabel, onAction, count }: SectionHeaderProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text
          style={{
            fontSize: 17,
            fontWeight: '600',
            color: COLORS.text,
            letterSpacing: -0.2,
          }}
        >
          {title}
        </Text>
        {count !== undefined && (
          <View
            style={{
              backgroundColor: COLORS.surfaceSecondary,
              borderRadius: 10,
              paddingHorizontal: 7,
              paddingVertical: 2,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.textSecondary }}>
              {count}
            </Text>
          </View>
        )}
      </View>
      {actionLabel && onAction && (
        <AnimatedPressable onPress={onAction}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.primary }}>
            {actionLabel}
          </Text>
        </AnimatedPressable>
      )}
    </View>
  );
}
