import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, Animated } from 'react-native';
import { useRouter, Stack, useFocusEffect } from 'expo-router';
import { Plus, FileText, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { listEstimates, Estimate } from '@/utils/api';

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US');
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}


/** Date and time, so a row says when it happened, not just that it did. */
function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '\u2014';
  const d = new Date(dateStr);
  return (
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
    ', ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}

function AnimatedListItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 350, delay: index * 60, useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>;
}

export default function EstimatesListScreen() {
  const router = useRouter();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);

  // Reload on focus so an estimate created from the + button appears when the
  // sheet closes, instead of only after an app restart.
  useFocusEffect(
    useCallback(() => {
      listEstimates()
        .then((data) => { setEstimates(data); setLoading(false); })
        .catch((e) => { console.error('[EstimatesList] Failed', e); setLoading(false); });
    }, [])
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen
        options={{
          title: 'Estimates',
          headerRight: () => (
            <AnimatedPressable onPress={() => { console.log('[EstimatesList] New estimate'); router.push('/estimates/new'); }}>
              <Plus size={22} color={COLORS.primary} />
            </AnimatedPressable>
          ),
        }}
      />
      <FlatList
        data={loading ? [] : estimates}
        keyExtractor={item => item.id}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListEmptyComponent={loading ? <SkeletonList count={4} /> : (
          <EmptyState icon={<FileText size={28} color={COLORS.primary} />} title="No estimates yet" subtitle="Create your first estimate to send to a customer." actionLabel="New estimate" onAction={() => router.push('/estimates/new')} />
        )}
        renderItem={({ item, index }) => (
          <AnimatedListItem index={index}>
            <AnimatedPressable onPress={() => { console.log(`[EstimatesList] Navigate to ${item.id}`); router.push(`/estimates/${item.id}` as any); }}>
              <View style={{ backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 }} numberOfLines={1}>{item.title}</Text>
                  <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{item.customer?.name} · Created {formatDateTime(item.created_at)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.text, fontVariant: ['tabular-nums'] }}>{formatCurrency(item.total)}</Text>
                  <StatusBadge status={item.status} />
                </View>
                <ChevronRight size={16} color={COLORS.textTertiary} style={{ marginLeft: 8 }} />
              </View>
            </AnimatedPressable>
          </AnimatedListItem>
        )}
      />
    </View>
  );
}
