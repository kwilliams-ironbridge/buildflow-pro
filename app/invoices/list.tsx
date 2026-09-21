import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, Animated } from 'react-native';
import { useRouter, Stack, useFocusEffect } from 'expo-router';
import { Plus, Receipt, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { listInvoices, Invoice } from '@/utils/api';

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US');
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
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

export default function InvoicesListScreen() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  // Reload on focus so an invoice created from the + button, or a payment
  // recorded on the detail screen, is reflected when you come back here.
  useFocusEffect(
    useCallback(() => {
      listInvoices()
        .then((data) => { setInvoices(data); setLoading(false); })
        .catch((e) => { console.error('[InvoicesList] Failed', e); setLoading(false); });
    }, [])
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen
        options={{
          title: 'Invoices',
          headerRight: () => (
            <AnimatedPressable onPress={() => { console.log('[InvoicesList] New invoice'); router.push('/invoices/new'); }}>
              <Plus size={22} color={COLORS.primary} />
            </AnimatedPressable>
          ),
        }}
      />
      <FlatList
        data={loading ? [] : invoices}
        keyExtractor={item => item.id}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListEmptyComponent={loading ? <SkeletonList count={4} /> : (
          <EmptyState icon={<Receipt size={28} color={COLORS.primary} />} title="No invoices yet" subtitle="Create your first invoice to start getting paid." actionLabel="New invoice" onAction={() => router.push('/invoices/new')} />
        )}
        renderItem={({ item, index }) => {
          const isOverdue = item.status === 'overdue';
          const balanceDisplay = formatCurrency(item.balance_due);
          const dueDateDisplay = formatDate(item.due_date);
          const invoiceNum = item.id.slice(-4).toUpperCase();

          return (
            <AnimatedListItem index={index}>
              <AnimatedPressable onPress={() => { console.log(`[InvoicesList] Navigate to ${item.id}`); router.push(`/invoices/${item.id}` as any); }}>
                <View style={{ backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: isOverdue ? 'rgba(220,38,38,0.15)' : COLORS.border, flexDirection: 'row', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 }} numberOfLines={1}>
                      {item.customer?.name}
                    </Text>
                    {/* The second line used to read "#1A2B · Oct 20" with no
                        label, so a bare date could be read as either the day it
                        was written or the day it is owed. Both are now named. */}
                    <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
                      #{invoiceNum} · Created {formatDateTime(item.created_at)}
                    </Text>
                    {item.due_date && (
                      <Text style={{ fontSize: 13, marginTop: 1, color: isOverdue ? COLORS.danger : COLORS.textSecondary, fontWeight: isOverdue ? '600' : '400' }}>
                        {isOverdue ? 'Overdue, was due ' : 'Due '}{dueDateDisplay}
                      </Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: isOverdue ? COLORS.danger : COLORS.text, fontVariant: ['tabular-nums'] }}>{balanceDisplay}</Text>
                    <StatusBadge status={item.status} />
                  </View>
                  <ChevronRight size={16} color={COLORS.textTertiary} style={{ marginLeft: 8 }} />
                </View>
              </AnimatedPressable>
            </AnimatedListItem>
          );
        }}
      />
    </View>
  );
}
