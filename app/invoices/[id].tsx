import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { User, Calendar, CheckCircle, X, ChevronDown } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { LineItemRow } from '@/components/LineItemRow';
import { SkeletonList } from '@/components/SkeletonLoader';
import { getInvoice, sendInvoice, recordPayment, InvoiceDetail, Payment } from '@/utils/api';
import { shareDocument } from '@/utils/shareDocument';
import { formatDay as formatDate } from '@/utils/dates';
import { reportMissing } from '@/utils/formFeedback';

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}


/** Date and time. Used wherever "when exactly" is the thing being asked. */
function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '\u2014';
  const d = new Date(dateStr);
  return (
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' at ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}

function isOverdueDate(dateStr?: string): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

const PAYMENT_METHODS: Payment['payment_method'][] = ['cash', 'check', 'card', 'bank_transfer', 'other'];
const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Cash',
  check: 'Check',
  card: 'Card',
  bank_transfer: 'Bank Transfer',
  other: 'Other',
};

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_method: 'check' as Payment['payment_method'],
    payment_date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [savingPayment, setSavingPayment] = useState(false);

  useEffect(() => {
    loadInvoice();
  }, [id]);

  const loadInvoice = async () => {
    try {
      const data = await getInvoice(id);
      setInvoice(data);
    } catch (e) {
      console.error(`[InvoiceDetail] Failed to load ${id}`, e);
    } finally {
      setLoading(false);
    }
  };

  const markSent = useCallback(async () => {
    try {
      const updated = await sendInvoice(id);
      setInvoice(prev => prev ? { ...prev, status: updated.status, sent_at: updated.sent_at } : prev);
    } catch (e) {
      console.error('[InvoiceDetail] Mark sent failed', e);
      Alert.alert('Not marked as sent', 'Your invoice was shared, but BuildFlow could not save the change.');
    }
  }, [id]);

  const handleSend = useCallback(async () => {
    if (!invoice) {
      Alert.alert('Still loading', 'Give it a second, then tap Send again.');
      return;
    }
    setActionLoading(true);
    try {
      const outcome = await shareDocument({ kind: 'Invoice', ...invoice }, () => setActionLoading(false));
      // silent-ok: the user closed the share sheet themselves, and the same
      // Send button is still there.
      if (outcome === 'cancelled') return;
      // silent-ok: a second copy went out. It must not undo a later status.
      if (invoice.status !== 'draft') return;
      if (outcome === 'sent') {
        await markSent();
      } else {
        Alert.alert('Mark as sent?', 'You saved, copied or printed this invoice. Does your customer have it?', [
          { text: 'Not yet', style: 'cancel' },
          { text: 'Mark as Sent', onPress: markSent },
        ]);
      }
    } catch (e) {
      console.error('[InvoiceDetail] Send failed', e);
      Alert.alert('Could not send', 'Nothing was sent and this invoice was not changed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  }, [invoice, markSent]);

  const handleRecordPayment = useCallback(async () => {
    if (!paymentForm.amount) {
      reportMissing(['Amount: enter how much was paid']);
      return;
    }
    console.log(`[InvoiceDetail] Record payment for invoice ${id}`, paymentForm);
    setSavingPayment(true);
    try {
      const updated = await recordPayment(id, {
        amount: parseFloat(paymentForm.amount),
        payment_method: paymentForm.payment_method,
        payment_date: paymentForm.payment_date,
        notes: paymentForm.notes.trim() || undefined,
      });
      setInvoice(updated);
      setShowPaymentModal(false);
      setPaymentForm({ amount: '', payment_method: 'check', payment_date: new Date().toISOString().split('T')[0], notes: '' });
    } catch (e) {
      console.error('[InvoiceDetail] Record payment failed', e);
      Alert.alert('Error', 'Could not record payment. Please try again.');
    } finally {
      setSavingPayment(false);
    }
  }, [id, paymentForm]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <Stack.Screen options={{ title: 'Invoice' }} />
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16 }}>
          <SkeletonList count={3} />
        </ScrollView>
      </View>
    );
  }

  if (!invoice) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ title: 'Invoice' }} />
        <Text style={{ color: COLORS.textSecondary }}>Invoice not found</Text>
      </View>
    );
  }

  const invoiceNum = invoice.id.slice(-4).toUpperCase();
  const totalDisplay = formatCurrency(invoice.total);
  const amountPaidDisplay = formatCurrency(invoice.amount_paid);
  const balanceDueDisplay = formatCurrency(invoice.balance_due);
  const dueDateDisplay = formatDate(invoice.due_date);
  const isOverdue = invoice.status === 'overdue' || (invoice.status === 'sent' && isOverdueDate(invoice.due_date));
  const isPaid = invoice.status === 'paid';

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen options={{ title: `Invoice #${invoiceNum}` }} />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 190 }}
      >
        {/* Paid banner */}
        {isPaid && (
          <View
            style={{
              backgroundColor: COLORS.accentMuted,
              borderRadius: 14,
              padding: 16,
              marginBottom: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              borderWidth: 1,
              borderColor: 'rgba(5,150,105,0.2)',
            }}
          >
            <CheckCircle size={22} color={COLORS.accent} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.accent }}>Paid in Full</Text>
          </View>
        )}

        {/* Header card */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            padding: 20,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: isOverdue ? 'rgba(220,38,38,0.2)' : COLORS.border,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 }}>INVOICE #{invoiceNum}</Text>
              <StatusBadge status={invoice.status} size="md" />
            </View>
            {invoice.customer && (
              <AnimatedPressable onPress={() => {
                console.log(`[InvoiceDetail] Navigate to customer ${invoice.customer_id}`);
                router.push(`/customers/${invoice.customer_id}` as any);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <User size={14} color={COLORS.textTertiary} />
                  <Text style={{ fontSize: 14, color: COLORS.primary, fontWeight: '500' }}>{invoice.customer.name}</Text>
                </View>
              </AnimatedPressable>
            )}
          </View>

          {/* Amounts */}
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>Total</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.text, fontVariant: ['tabular-nums'] }}>{totalDisplay}</Text>
            </View>
            {invoice.amount_paid > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>Amount paid</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.accent, fontVariant: ['tabular-nums'] }}>{amountPaidDisplay}</Text>
              </View>
            )}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: COLORS.divider,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.text }}>Balance due</Text>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '800',
                  color: invoice.balance_due > 0 ? (isOverdue ? COLORS.danger : COLORS.text) : COLORS.accent,
                  fontVariant: ['tabular-nums'],
                  letterSpacing: -0.5,
                }}
              >
                {balanceDueDisplay}
              </Text>
            </View>
          </View>

          {/* The invoice's own history. Three months later, "when did I send
              this and when did they pay" is the only question that matters,
              and a status badge alone never answers it. */}
          <View style={{ marginTop: 12, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color={COLORS.textTertiary} />
              <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                Created {formatDateTime(invoice.created_at)}
              </Text>
            </View>
            {invoice.sent_at ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                  Sent {formatDateTime(invoice.sent_at)}
                </Text>
              </View>
            ) : null}
            {invoice.paid_at ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color={COLORS.accent} />
                <Text style={{ fontSize: 14, color: COLORS.accent, fontWeight: '600' }}>
                  Paid in full {formatDateTime(invoice.paid_at)}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Due date */}
          {invoice.due_date && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
              <Calendar size={14} color={isOverdue ? COLORS.danger : COLORS.textTertiary} />
              <Text style={{ fontSize: 14, color: isOverdue ? COLORS.danger : COLORS.textSecondary, fontWeight: isOverdue ? '600' : '400' }}>
                {isOverdue ? 'Overdue, was due ' : 'Due '}{dueDateDisplay}
              </Text>
            </View>
          )}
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
          <Text style={{ fontSize: 17, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Line Items</Text>
          {invoice.line_items.length === 0 ? (
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, paddingVertical: 16 }}>No line items.</Text>
          ) : (
            <>
              {invoice.line_items.map(item => <LineItemRow key={item.id} item={item} />)}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTopWidth: 2, borderTopColor: COLORS.border, marginTop: 4 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.text }}>Total</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, fontVariant: ['tabular-nums'] }}>{totalDisplay}</Text>
              </View>
            </>
          )}
        </View>

        {/* Payment History */}
        {invoice.payments.length > 0 && (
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
            <Text style={{ fontSize: 17, fontWeight: '600', color: COLORS.text, marginBottom: 12 }}>Payment History</Text>
            {invoice.payments.map((payment: Payment) => (
              <View key={payment.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.divider }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: COLORS.text }}>{PAYMENT_METHOD_LABELS[payment.payment_method]}</Text>
                  <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
                    {formatDate(payment.payment_date)}{payment.notes ? ` \u00b7 ${payment.notes}` : ''}
                  </Text>
                  {/* When it was entered, which can differ from the payment date
                      the user typed in. Useful when a figure is disputed. */}
                  <Text style={{ fontSize: 12, color: COLORS.textTertiary }}>
                    Recorded {formatDateTime(payment.created_at)}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.accent, fontVariant: ['tabular-nums'] }}>
                  +{formatCurrency(payment.amount)}
                </Text>
              </View>
            ))}
          </View>
        )}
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
        {invoice.status === 'draft' && (
          <AnimatedPressable onPress={handleSend} disabled={actionLoading}>
            <View style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>
                {actionLoading ? 'Getting it ready...' : 'Send Invoice'}
              </Text>
            </View>
          </AnimatedPressable>
        )}
        {(invoice.status === 'sent' || invoice.status === 'overdue') && (
          <AnimatedPressable onPress={handleSend} disabled={actionLoading}>
            <View style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary }}>
                {actionLoading ? 'Getting it ready...' : 'Send Again'}
              </Text>
            </View>
          </AnimatedPressable>
        )}
        {(invoice.status === 'sent' || invoice.status === 'overdue') && (
          <AnimatedPressable onPress={() => {
            console.log(`[InvoiceDetail] Open payment modal for invoice ${id}`);
            setPaymentForm(prev => ({ ...prev, amount: String(invoice.balance_due) }));
            setShowPaymentModal(true);
          }}>
            <View style={{ backgroundColor: COLORS.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>Record Payment</Text>
            </View>
          </AnimatedPressable>
        )}
        {isPaid && (
          <View style={{ backgroundColor: COLORS.accentMuted, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.accent }}>Paid in Full</Text>
          </View>
        )}
      </View>

      {/* Payment modal */}
      <Modal visible={showPaymentModal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text }}>Record Payment</Text>
            <AnimatedPressable onPress={() => setShowPaymentModal(false)}>
              <X size={22} color={COLORS.textSecondary} />
            </AnimatedPressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Amount</Text>
              <TextInput
                value={paymentForm.amount}
                onChangeText={text => setPaymentForm(prev => ({ ...prev, amount: text }))}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor={COLORS.textTertiary}
                style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8 }}>Payment Method</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {PAYMENT_METHODS.map(method => (
                  <AnimatedPressable key={method} onPress={() => setPaymentForm(prev => ({ ...prev, payment_method: method }))}>
                    <View style={{ backgroundColor: paymentForm.payment_method === method ? COLORS.primary : COLORS.surfaceSecondary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: paymentForm.payment_method === method ? COLORS.primary : COLORS.border }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: paymentForm.payment_method === method ? '#FFFFFF' : COLORS.textSecondary }}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </Text>
                    </View>
                  </AnimatedPressable>
                ))}
              </View>
            </View>

            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Date</Text>
              <TextInput
                value={paymentForm.payment_date}
                onChangeText={text => setPaymentForm(prev => ({ ...prev, payment_date: text }))}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textTertiary}
                style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Notes</Text>
              <TextInput
                value={paymentForm.notes}
                onChangeText={text => setPaymentForm(prev => ({ ...prev, notes: text }))}
                placeholder="e.g. Check #1234"
                placeholderTextColor={COLORS.textTertiary}
                style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
              />
            </View>

            <AnimatedPressable onPress={handleRecordPayment} disabled={savingPayment || !paymentForm.amount}>
              <View style={{ backgroundColor: savingPayment || !paymentForm.amount ? COLORS.textTertiary : COLORS.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 8 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{savingPayment ? 'Saving...' : 'Record Payment'}</Text>
              </View>
            </AnimatedPressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
