import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import {
  Phone,
  Mail,
  MapPin,
  FileText,
  Briefcase,
  Receipt,
  ChevronRight,
  Edit2,
  Check,
  X,
} from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { getCustomer, updateCustomer, CustomerDetail } from '@/utils/api';

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US');
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({ name: '', phone: '', email: '', address: '', notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCustomer();
  }, [id]);

  const loadCustomer = async () => {
    try {
      const data = await getCustomer(id);
      setCustomer(data);
      setEditData({ name: data.name, phone: data.phone, email: data.email, address: data.address, notes: data.notes || '' });
    } catch (e) {
      console.error(`[CustomerDetail] Failed to load customer ${id}`, e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = useCallback(async () => {
    // silent-ok: the edit form only renders once the customer has loaded, so
    // there is no Save button on screen to press while this is null.
    if (!customer) return;
    console.log(`[CustomerDetail] Saving customer ${id}`, editData);
    setSaving(true);
    try {
      const updated = await updateCustomer(id, editData);
      setCustomer({ ...customer, ...updated });
      setEditing(false);
    } catch (e) {
      console.error('[CustomerDetail] Save failed', e);
      Alert.alert('Save failed', 'Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [customer, id, editData]);

  const handleCancelEdit = useCallback(() => {
    console.log('[CustomerDetail] Cancel edit');
    if (customer) {
      setEditData({ name: customer.name, phone: customer.phone, email: customer.email, address: customer.address, notes: customer.notes || '' });
    }
    setEditing(false);
  }, [customer]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <Stack.Screen options={{ title: 'Customer' }} />
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <SkeletonList count={3} />
        </ScrollView>
      </View>
    );
  }

  if (!customer) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ title: 'Customer' }} />
        <Text style={{ color: COLORS.textSecondary }}>Customer not found</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen
        options={{
          title: customer.name,
          headerRight: () => (
            editing ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <AnimatedPressable onPress={handleCancelEdit}>
                  <View style={{ padding: 4 }}>
                    <X size={20} color={COLORS.danger} />
                  </View>
                </AnimatedPressable>
                <AnimatedPressable onPress={handleSave} disabled={saving}>
                  <View style={{ padding: 4 }}>
                    <Check size={20} color={COLORS.accent} />
                  </View>
                </AnimatedPressable>
              </View>
            ) : (
              <AnimatedPressable onPress={() => {
                console.log('[CustomerDetail] Enter edit mode');
                setEditing(true);
              }}>
                <View style={{ padding: 4 }}>
                  <Edit2 size={20} color={COLORS.primary} />
                </View>
              </AnimatedPressable>
            )
          ),
        }}
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      >
        {/* Contact Card */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 16,
            padding: 16,
            marginBottom: 24,
            borderWidth: 1,
            borderColor: COLORS.border,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          {editing ? (
            <View style={{ gap: 12 }}>
              {[
                { label: 'Full Name', key: 'name', keyboard: 'default' as const },
                { label: 'Phone', key: 'phone', keyboard: 'phone-pad' as const },
                { label: 'Email', key: 'email', keyboard: 'email-address' as const },
                { label: 'Address', key: 'address', keyboard: 'default' as const },
              ].map(field => (
                <View key={field.key}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 }}>
                    {field.label}
                  </Text>
                  <TextInput
                    value={editData[field.key as keyof typeof editData]}
                    onChangeText={text => setEditData(prev => ({ ...prev, [field.key]: text }))}
                    keyboardType={field.keyboard}
                    autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
                    style={{
                      backgroundColor: COLORS.surfaceSecondary,
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 15,
                      color: COLORS.text,
                      borderWidth: 1,
                      borderColor: COLORS.border,
                    }}
                  />
                </View>
              ))}
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text }}>{customer.name}</Text>
              {/* When they became a customer. Useful on its own, and it is the
                  first thing asked when someone claims a longer history. */}
              <Text style={{ fontSize: 13, color: COLORS.textTertiary, marginTop: -8 }}>
                Customer since {formatDate(customer.created_at)}
              </Text>
              <AnimatedPressable onPress={() => {
                console.log(`[CustomerDetail] Call ${customer.phone}`);
                Linking.openURL(`tel:${customer.phone}`);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.accentMuted, alignItems: 'center', justifyContent: 'center' }}>
                    <Phone size={16} color={COLORS.accent} />
                  </View>
                  <Text style={{ fontSize: 15, color: COLORS.accent, fontWeight: '500' }}>{customer.phone}</Text>
                </View>
              </AnimatedPressable>
              <AnimatedPressable onPress={() => {
                console.log(`[CustomerDetail] Email ${customer.email}`);
                Linking.openURL(`mailto:${customer.email}`);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.blueMuted, alignItems: 'center', justifyContent: 'center' }}>
                    <Mail size={16} color={COLORS.blue} />
                  </View>
                  <Text style={{ fontSize: 15, color: COLORS.blue, fontWeight: '500' }}>{customer.email}</Text>
                </View>
              </AnimatedPressable>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.surfaceSecondary, alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={16} color={COLORS.textSecondary} />
                </View>
                <Text style={{ fontSize: 15, color: COLORS.textSecondary, flex: 1, lineHeight: 22 }}>{customer.address}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Notes */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader title="Notes" />
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: COLORS.border,
              overflow: 'hidden',
            }}
          >
            <TextInput
              value={editing ? editData.notes : (customer.notes || '')}
              onChangeText={text => editing && setEditData(prev => ({ ...prev, notes: text }))}
              placeholder="Add notes about this customer..."
              placeholderTextColor={COLORS.textTertiary}
              multiline
              editable={editing}
              style={{
                padding: 14,
                fontSize: 15,
                color: COLORS.text,
                lineHeight: 22,
                minHeight: 80,
              }}
            />
          </View>
        </View>

        {/* Estimates */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            title="Estimates"
            count={customer.estimates.length}
            actionLabel="New"
            onAction={() => {
              console.log(`[CustomerDetail] New estimate for customer ${id}`);
              router.push({ pathname: '/estimates/new', params: { customer_id: id } });
            }}
          />
          {customer.estimates.length === 0 ? (
            <EmptyState
              icon={<FileText size={24} color={COLORS.primary} />}
              title="No estimates"
              subtitle="Create an estimate for this customer."
            />
          ) : (
            customer.estimates.map(est => (
              <AnimatedPressable key={est.id} onPress={() => {
                console.log(`[CustomerDetail] Navigate to estimate ${est.id}`);
                router.push(`/estimates/${est.id}` as any);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.divider, gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '500', color: COLORS.text }} numberOfLines={1}>{est.title}</Text>
                    <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{formatDate(est.created_at)}</Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, fontVariant: ['tabular-nums'] }}>{formatCurrency(est.total)}</Text>
                  <StatusBadge status={est.status} />
                  <ChevronRight size={14} color={COLORS.textTertiary} />
                </View>
              </AnimatedPressable>
            ))
          )}
        </View>

        {/* Jobs */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            title="Jobs"
            count={customer.jobs.length}
            actionLabel="New"
            onAction={() => {
              console.log(`[CustomerDetail] New job for customer ${id}`);
              router.push({ pathname: '/jobs/new', params: { customer_id: id } });
            }}
          />
          {customer.jobs.length === 0 ? (
            <EmptyState
              icon={<Briefcase size={24} color={COLORS.primary} />}
              title="No jobs"
              subtitle="Schedule a job for this customer."
            />
          ) : (
            customer.jobs.map(job => (
              <AnimatedPressable key={job.id} onPress={() => {
                console.log(`[CustomerDetail] Navigate to job ${job.id}`);
                router.push(`/jobs/${job.id}` as any);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.divider, gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '500', color: COLORS.text }} numberOfLines={1}>{job.title}</Text>
                    <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{formatDate(job.scheduled_date)}</Text>
                  </View>
                  <StatusBadge status={job.status} />
                  <ChevronRight size={14} color={COLORS.textTertiary} />
                </View>
              </AnimatedPressable>
            ))
          )}
        </View>

        {/* Invoices */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            title="Invoices"
            count={customer.invoices.length}
            actionLabel="New"
            onAction={() => {
              console.log(`[CustomerDetail] New invoice for customer ${id}`);
              router.push({ pathname: '/invoices/new', params: { customer_id: id } });
            }}
          />
          {customer.invoices.length === 0 ? (
            <EmptyState
              icon={<Receipt size={24} color={COLORS.primary} />}
              title="No invoices"
              subtitle="Create an invoice for this customer."
            />
          ) : (
            customer.invoices.map(inv => (
              <AnimatedPressable key={inv.id} onPress={() => {
                console.log(`[CustomerDetail] Navigate to invoice ${inv.id}`);
                router.push(`/invoices/${inv.id}` as any);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.divider, gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '500', color: COLORS.text }} numberOfLines={1}>Invoice #{inv.id.slice(-4).toUpperCase()}</Text>
                    <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>Balance: {formatCurrency(inv.balance_due)}</Text>
                  </View>
                  <StatusBadge status={inv.status} />
                  <ChevronRight size={14} color={COLORS.textTertiary} />
                </View>
              </AnimatedPressable>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
