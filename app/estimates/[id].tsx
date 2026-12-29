import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { User, Calendar, ChevronRight } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { LineItemRow } from '@/components/LineItemRow';
import { SkeletonList } from '@/components/SkeletonLoader';
import { getEstimate, sendEstimate, approveEstimate, EstimateDetail, LineItem } from '@/utils/api';
import { shareDocument } from '@/utils/shareDocument';
import { formatDay as formatDate } from '@/utils/dates';

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}



/** Date and time, for the moments where "when exactly" is the question. */
function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '\u2014';
  const d = new Date(dateStr);
  return (
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' at ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}

function groupLineItems(items: LineItem[]): Record<string, LineItem[]> {
  return items.reduce((acc, item) => {
    const key = item.type;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<string, LineItem[]>);
}

const TYPE_LABELS: Record<string, string> = { labor: 'Labor', material: 'Materials', other: 'Other' };

export default function EstimateDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [estimate, setEstimate] = useState<EstimateDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadEstimate();
  }, [id]);

  const loadEstimate = async () => {
    try {
      const data = await getEstimate(id);
      setEstimate(data);
    } catch (e) {
      console.error(`[EstimateDetail] Failed to load ${id}`, e);
    } finally {
      setLoading(false);
    }
  };

  const markSent = useCallback(async () => {
    try {
      const updated = await sendEstimate(id);
      setEstimate(prev => prev ? { ...prev, status: updated.status, sent_at: updated.sent_at } : prev);
    } catch (e) {
      console.error('[EstimateDetail] Mark sent failed', e);
      Alert.alert('Not marked as sent', 'Your estimate was shared, but BuildFlow could not save the change.');
    }
  }, [id]);

  const handleSend = useCallback(async () => {
    if (!estimate) {
      Alert.alert('Still loading', 'Give it a second, then tap Send again.');
      return;
    }
    setActionLoading(true);
    try {
      const outcome = await shareDocument({ kind: 'Estimate', ...estimate }, () => setActionLoading(false));
      // silent-ok: the user closed the share sheet themselves, and the same
      // Send button is still there.
      if (outcome === 'cancelled') return;
      // silent-ok: a second copy went out. It must not undo a later status.
      if (estimate.status !== 'draft') return;
      if (outcome === 'sent') {
        await markSent();
      } else {
        Alert.alert('Mark as sent?', 'You saved, copied or printed this estimate. Does your customer have it?', [
          { text: 'Not yet', style: 'cancel' },
          { text: 'Mark as Sent', onPress: markSent },
        ]);
      }
    } catch (e) {
      console.error('[EstimateDetail] Send failed', e);
      Alert.alert('Could not send', 'Nothing was sent and this estimate was not changed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  }, [estimate, markSent]);

  const handleApprove = useCallback(async () => {
    console.log(`[EstimateDetail] Approve estimate ${id}`);
    setActionLoading(true);
    try {
      const updated = await approveEstimate(id);
      setEstimate(prev => prev ? { ...prev, status: updated.status } : prev);
    } catch (e) {
      console.error('[EstimateDetail] Approve failed', e);
      Alert.alert('Error', 'Could not approve estimate. Please try again.');
    } finally {
      setActionLoading(false);
    }
  }, [id]);

  const handleCreateInvoice = useCallback(() => {
    console.log(`[EstimateDetail] Create invoice from estimate ${id}`);
    router.push({ pathname: '/invoices/new', params: { estimate_id: id } });
  }, [id, router]);

  const handleCreateJob = useCallback(() => {
    console.log(`[EstimateDetail] Create job from estimate ${id}`);
    router.push({ pathname: '/jobs/new', params: { estimate_id: id, customer_id: estimate?.customer_id } });
  }, [id, estimate, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <Stack.Screen options={{ title: 'Estimate' }} />
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16 }}>
          <SkeletonList count={3} />
        </ScrollView>
      </View>
    );
  }

  if (!estimate) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ title: 'Estimate' }} />
        <Text style={{ color: COLORS.textSecondary }}>Estimate not found</Text>
      </View>
    );
  }

  const grouped = groupLineItems(estimate.line_items);
  const groupKeys = Object.keys(grouped);
  const totalDisplay = formatCurrency(estimate.total);
  const validUntilDisplay = formatDate(estimate.valid_until);
  const createdDisplay = formatDate(estimate.created_at);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen options={{ title: estimate.title }} />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      >
        {/* Header card */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            padding: 20,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: COLORS.border,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text, letterSpacing: -0.3, marginBottom: 6 }}>
                {estimate.title}
              </Text>
              {estimate.description ? (
                <Text style={{ fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 }}>
                  {estimate.description}
                </Text>
              ) : null}
            </View>
            <StatusBadge status={estimate.status} size="md" />
          </View>

          <Text style={{ fontSize: 36, fontWeight: '800', color: COLORS.text, letterSpacing: -1, marginBottom: 16, fontVariant: ['tabular-nums'] }}>
            {totalDisplay}
          </Text>

          <View style={{ gap: 10 }}>
            {estimate.customer && (
              <AnimatedPressable onPress={() => {
                console.log(`[EstimateDetail] Navigate to customer ${estimate.customer_id}`);
                router.push(`/customers/${estimate.customer_id}` as any);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <User size={14} color={COLORS.textTertiary} />
                  <Text style={{ fontSize: 14, color: COLORS.primary, fontWeight: '500' }}>
                    {estimate.customer.name}
                  </Text>
                  <ChevronRight size={12} color={COLORS.primary} />
                </View>
              </AnimatedPressable>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Calendar size={14} color={COLORS.textTertiary} />
              <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                Created {formatDateTime(estimate.created_at)}
              </Text>
            </View>
            {estimate.sent_at ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Calendar size={14} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                  Sent {formatDateTime(estimate.sent_at)}
                </Text>
              </View>
            ) : null}
            {estimate.approved_at ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Calendar size={14} color={COLORS.accent} />
                <Text style={{ fontSize: 14, color: COLORS.accent, fontWeight: '600' }}>
                  Approved {formatDateTime(estimate.approved_at)}
                </Text>
              </View>
            ) : null}
            {estimate.valid_until && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Calendar size={14} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                  Valid until {validUntilDisplay}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Line Items */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            padding: 16,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: COLORS.border,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <Text style={{ fontSize: 17, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>
            Line Items
          </Text>

          {estimate.line_items.length === 0 ? (
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, paddingVertical: 16 }}>No line items added.</Text>
          ) : (
            <>
              {groupKeys.map(type => {
                const items = grouped[type];
                const subtotal = items.reduce((sum, li) => sum + li.total, 0);
                const subtotalDisplay = formatCurrency(subtotal);
                const typeLabel = TYPE_LABELS[type] || type;

                return (
                  <View key={type} style={{ marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {typeLabel}
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontVariant: ['tabular-nums'] }}>
                        {subtotalDisplay}
                      </Text>
                    </View>
                    {items.map(item => <LineItemRow key={item.id} item={item} />)}
                  </View>
                );
              })}

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 16,
                  borderTopWidth: 2,
                  borderTopColor: COLORS.border,
                  marginTop: 4,
                }}
              >
                <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.text }}>Total</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, fontVariant: ['tabular-nums'] }}>
                  {totalDisplay}
                </Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Actions bar */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: COLORS.surface,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          padding: 16,
          paddingBottom: 32,
          gap: 10,
        }}
      >
        {estimate.status === 'draft' && (
          <AnimatedPressable onPress={handleSend} disabled={actionLoading}>
            <View style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>
                {actionLoading ? 'Getting it ready...' : 'Send Estimate'}
              </Text>
            </View>
          </AnimatedPressable>
        )}

        {estimate.status === 'sent' && (
          <AnimatedPressable onPress={handleSend} disabled={actionLoading}>
            <View style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary }}>
                {actionLoading ? 'Getting it ready...' : 'Send Again'}
              </Text>
            </View>
          </AnimatedPressable>
        )}
        {estimate.status === 'sent' && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <AnimatedPressable onPress={handleApprove} disabled={actionLoading} style={{ flex: 1 }}>
              <View style={{ backgroundColor: COLORS.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                  {actionLoading ? '...' : 'Mark Approved'}
                </Text>
              </View>
            </AnimatedPressable>
            <AnimatedPressable onPress={handleCreateInvoice} style={{ flex: 1 }}>
              <View style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.primary }}>Create Invoice</Text>
              </View>
            </AnimatedPressable>
          </View>
        )}

        {estimate.status === 'approved' && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <AnimatedPressable onPress={handleCreateInvoice} style={{ flex: 1 }}>
              <View style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>Create Invoice</Text>
              </View>
            </AnimatedPressable>
            <AnimatedPressable onPress={handleCreateJob} style={{ flex: 1 }}>
              <View style={{ backgroundColor: COLORS.accentMuted, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.accent }}>Create Job</Text>
              </View>
            </AnimatedPressable>
          </View>
        )}

        {estimate.status === 'declined' && (
          <AnimatedPressable onPress={() => {
            console.log(`[EstimateDetail] Duplicate estimate ${id}`);
            router.push({ pathname: '/estimates/new', params: { duplicate_id: id, customer_id: estimate.customer_id } });
          }}>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.text }}>Duplicate Estimate</Text>
            </View>
          </AnimatedPressable>
        )}
      </View>
    </View>
  );
}
