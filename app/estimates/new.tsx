import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { useRouter, Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Plus, Trash2, ChevronDown, X } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CustomerAvatar } from '@/components/CustomerAvatar';
import { listCustomers, createEstimate, getEstimate, Customer, LineItem } from '@/utils/api';
import { toDayString } from '@/utils/dates';
import { reportMissing } from '@/utils/formFeedback';

type LineItemDraft = Omit<LineItem, 'id' | 'total'>;

function formatCurrency(amount: number): string {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function NewEstimateScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ customer_id?: string; duplicate_id?: string }>();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);

  /**
   * "New customer" looked like a dead button, and for a brand new user with no
   * customers it was the end of the road: the sheet slid away and nothing
   * happened, so no estimate, job or invoice could ever be created.
   *
   * It was never dead. It closed the sheet and pushed in the same tick, and a
   * navigation that lands while a pageSheet is still animating away gets
   * dropped on the floor. So the route waits until the sheet is actually gone.
   * onDismiss is the exact signal on iOS and the timer is the fallback;
   * whichever fires first clears the ref, so the push happens once.
   */
  const pendingRoute = useRef<string | null>(null);
  const awaitingNewCustomer = useRef(false);

  const flushPendingRoute = useCallback(() => {
    const next = pendingRoute.current;
    pendingRoute.current = null;
    if (next) router.push(next as any);
  }, [router]);

  const goCreateCustomer = useCallback(() => {
    awaitingNewCustomer.current = true;
    pendingRoute.current = '/customers/new?pick=1';
    setShowCustomerPicker(false);
    setTimeout(flushPendingRoute, 450);
  }, [flushPendingRoute]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [validUntil, setValidUntil] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([
    { description: '', type: 'labor', quantity: 1, unit_price: 0 },
  ]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // On focus, not on mount. This screen stays mounted while the user goes
  // off to create a customer, so a mount-only load would come back to a
  // picker that still says there are none.
  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [])
  );

  const loadCustomers = async () => {
    try {
      const data = await listCustomers();
      setCustomers(data);

      // Coming back from "New customer": select the one just created so the
      // user is not asked to find it in a list they have only one entry in.
      if (awaitingNewCustomer.current && data.length) {
        awaitingNewCustomer.current = false;
        const newest = [...data].sort((a, b) =>
          String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
        )[0];
        if (newest) setSelectedCustomer(newest);
      }
      if (params.customer_id) {
        const found = data.find(c => c.id === params.customer_id);
        if (found) setSelectedCustomer(found);
      }
      if (params.duplicate_id) {
        loadDuplicate(params.duplicate_id);
      }
    } catch (e) {
      console.error('[NewEstimate] Failed to load customers', e);
    }
  };

  const loadDuplicate = async (duplicateId: string) => {
    try {
      const est = await getEstimate(duplicateId);
      setTitle(est.title + ' (Copy)');
      setDescription(est.description || '');
      setLineItems(est.line_items.map(li => ({ description: li.description, type: li.type, quantity: li.quantity, unit_price: li.unit_price })));
    } catch (e) {
      console.error('[NewEstimate] Failed to load duplicate', e);
    }
  };

  const total = lineItems.reduce((sum, li) => sum + (li.quantity * li.unit_price), 0);

  const addLineItem = useCallback(() => {
    console.log('[NewEstimate] Add line item');
    setLineItems(prev => [...prev, { description: '', type: 'labor', quantity: 1, unit_price: 0 }]);
  }, []);

  const removeLineItem = useCallback((index: number) => {
    console.log(`[NewEstimate] Remove line item ${index}`);
    setLineItems(prev => prev.filter((_, i) => i !== index));
  }, []);

  const updateLineItem = useCallback((index: number, field: keyof LineItemDraft, value: string | number) => {
    setLineItems(prev => prev.map((li, i) => i === index ? { ...li, [field]: value } : li));
  }, []);

  const handleSave = useCallback(async () => {
    console.log('[NewEstimate] Save pressed', { title, customer: selectedCustomer?.id, lineItems });
    const newErrors: Record<string, string> = {};
    if (!selectedCustomer) newErrors.customer = 'Select a customer';
    if (!title.trim()) newErrors.title = 'Title is required';
    if (lineItems.length === 0) newErrors.lineItems = 'Add at least one line item';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      reportMissing(Object.values(newErrors));
      return;
    }

    setSaving(true);
    try {
      const estimate = await createEstimate({
        customer_id: selectedCustomer!.id,
        title: title.trim(),
        description: description.trim() || undefined,
        line_items: lineItems,
        valid_until: validUntil ? toDayString(validUntil) : undefined,
      });
      console.log('[NewEstimate] Created estimate', estimate.id);
      router.replace(`/estimates/${estimate.id}` as any);
    } catch (e) {
      console.error('[NewEstimate] Create failed', e);
      Alert.alert('Save failed', 'Could not create estimate. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [selectedCustomer, title, description, lineItems, validUntil, router]);

  const TYPE_OPTIONS: LineItemDraft['type'][] = ['labor', 'material', 'other'];
  const TYPE_LABELS: Record<string, string> = { labor: 'Labor', material: 'Material', other: 'Other' };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Stack.Screen
        options={{
          title: 'New Estimate',
          headerLeft: () => (
            <AnimatedPressable onPress={() => { console.log('[NewEstimate] Cancel'); router.back(); }}>
              <Text style={{ fontSize: 16, color: COLORS.primary }}>Cancel</Text>
            </AnimatedPressable>
          ),
        }}
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      >
        {/* Customer picker */}
        <View style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>
            Customer <Text style={{ color: COLORS.danger }}>*</Text>
          </Text>
          <AnimatedPressable onPress={() => { console.log('[NewEstimate] Open customer picker'); setShowCustomerPicker(true); }}>
            <View
              style={{
                backgroundColor: COLORS.surfaceSecondary,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderWidth: 1.5,
                borderColor: errors.customer ? COLORS.danger : COLORS.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {selectedCustomer ? (
                <>
                  <CustomerAvatar name={selectedCustomer.name} size={28} />
                  <Text style={{ flex: 1, fontSize: 15, color: COLORS.text, fontWeight: '500' }}>{selectedCustomer.name}</Text>
                </>
              ) : (
                <Text style={{ flex: 1, fontSize: 15, color: COLORS.textTertiary }}>Select a customer...</Text>
              )}
              <ChevronDown size={16} color={COLORS.textTertiary} />
            </View>
          </AnimatedPressable>
          {errors.customer && <Text style={{ fontSize: 13, color: COLORS.danger, marginTop: 4 }}>{errors.customer}</Text>}
        </View>

        {/* Title */}
        <View style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>
            Title <Text style={{ color: COLORS.danger }}>*</Text>
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Kitchen Remodel"
            placeholderTextColor={COLORS.textTertiary}
            style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1.5, borderColor: errors.title ? COLORS.danger : COLORS.border }}
          />
          {errors.title && <Text style={{ fontSize: 13, color: COLORS.danger, marginTop: 4 }}>{errors.title}</Text>}
        </View>

        {/* Description */}
        <View style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the scope of work..."
            placeholderTextColor={COLORS.textTertiary}
            multiline
            numberOfLines={3}
            style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, minHeight: 80, textAlignVertical: 'top' }}
          />
        </View>

        {/* Valid Until */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Valid Until</Text>
          <AnimatedPressable onPress={() => { console.log('[NewEstimate] Open date picker'); setShowDatePicker(true); }}>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 15, color: validUntil ? COLORS.text : COLORS.textTertiary }}>
                {validUntil ? validUntil.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select date...'}
              </Text>
              <ChevronDown size={16} color={COLORS.textTertiary} />
            </View>
          </AnimatedPressable>
          {showDatePicker && (
            <DateTimePicker
              value={validUntil || new Date()}
              mode="date"
              minimumDate={new Date()}
              onChange={(_, date) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (date) { console.log('[NewEstimate] Valid until date selected', date); setValidUntil(date); }
              }}
            />
          )}
        </View>

        {/* Line Items */}
        <View style={{ marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: '600', color: COLORS.text }}>Line Items</Text>
            <AnimatedPressable onPress={addLineItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primaryMuted, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                <Plus size={14} color={COLORS.primary} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.primary }}>Add item</Text>
              </View>
            </AnimatedPressable>
          </View>

          {lineItems.map((item, index) => {
            const itemTotal = item.quantity * item.unit_price;
            const itemTotalDisplay = formatCurrency(itemTotal);

            return (
              <View
                key={index}
                style={{
                  backgroundColor: COLORS.surface,
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary }}>Item {index + 1}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text, fontVariant: ['tabular-nums'] }}>{itemTotalDisplay}</Text>
                    {lineItems.length > 1 && (
                      <AnimatedPressable onPress={() => removeLineItem(index)}>
                        <Trash2 size={16} color={COLORS.danger} />
                      </AnimatedPressable>
                    )}
                  </View>
                </View>

                <TextInput
                  value={item.description}
                  onChangeText={text => updateLineItem(index, 'description', text)}
                  placeholder="Description..."
                  placeholderTextColor={COLORS.textTertiary}
                  style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
                />

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {/* Type selector */}
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textTertiary, marginBottom: 4 }}>TYPE</Text>
                    <View style={{ flexDirection: 'row', gap: 4 }}>
                      {TYPE_OPTIONS.map(t => (
                        <AnimatedPressable key={t} onPress={() => updateLineItem(index, 'type', t)} style={{ flex: 1 }}>
                          <View style={{ backgroundColor: item.type === t ? COLORS.primary : COLORS.surfaceSecondary, borderRadius: 8, paddingVertical: 6, alignItems: 'center', borderWidth: 1, borderColor: item.type === t ? COLORS.primary : COLORS.border }}>
                            <Text style={{ fontSize: 11, fontWeight: '600', color: item.type === t ? '#FFFFFF' : COLORS.textSecondary }}>{TYPE_LABELS[t]}</Text>
                          </View>
                        </AnimatedPressable>
                      ))}
                    </View>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textTertiary, marginBottom: 4 }}>QTY</Text>
                    <TextInput
                      value={String(item.quantity)}
                      onChangeText={text => updateLineItem(index, 'quantity', parseFloat(text) || 0)}
                      keyboardType="numeric"
                      style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, textAlign: 'center' }}
                    />
                  </View>
                  <View style={{ flex: 2 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textTertiary, marginBottom: 4 }}>UNIT PRICE</Text>
                    <TextInput
                      value={item.unit_price === 0 ? '' : String(item.unit_price)}
                      onChangeText={text => updateLineItem(index, 'unit_price', parseFloat(text) || 0)}
                      keyboardType="numeric"
                      placeholder="0.00"
                      placeholderTextColor={COLORS.textTertiary}
                      style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
                    />
                  </View>
                </View>
              </View>
            );
          })}

          {/* Running total */}
          <View style={{ backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.text }}>Estimate Total</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.primary, fontVariant: ['tabular-nums'] }}>{formatCurrency(total)}</Text>
          </View>
        </View>

        <AnimatedPressable onPress={handleSave} disabled={saving}>
          <View style={{ backgroundColor: saving ? COLORS.textTertiary : COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{saving ? 'Saving...' : 'Save Estimate'}</Text>
          </View>
        </AnimatedPressable>
      </ScrollView>

      {/* Customer picker modal */}
      <Modal
        visible={showCustomerPicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onDismiss={flushPendingRoute}
      >
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text }}>Select Customer</Text>
            <AnimatedPressable onPress={() => setShowCustomerPicker(false)}>
              <X size={22} color={COLORS.textSecondary} />
            </AnimatedPressable>
          </View>
          <FlatList
            data={customers}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: 16 }}
            // A brand new user opening this picker used to see a blank sheet
            // with no explanation and no way out but the X. Both the header row
            // and the empty state now lead straight to creating a customer.
            ListHeaderComponent={
              <AnimatedPressable onPress={goCreateCustomer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: COLORS.surface, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.primary }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primaryMuted }}>
                    <Text style={{ fontSize: 20, color: COLORS.primary, lineHeight: 22 }}>+</Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.primary }}>New customer</Text>
                </View>
              </AnimatedPressable>
            }
            ListEmptyComponent={
              <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', paddingTop: 8, lineHeight: 20 }}>
                No customers yet. Tap New customer above to add the first one.
              </Text>
            }
            renderItem={({ item }) => (
              <AnimatedPressable onPress={() => {
                console.log(`[NewEstimate] Customer selected: ${item.id}`);
                setSelectedCustomer(item);
                setShowCustomerPicker(false);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: COLORS.surface, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: selectedCustomer?.id === item.id ? COLORS.primary : COLORS.border }}>
                  <CustomerAvatar name={item.name} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text }}>{item.name}</Text>
                    <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{item.phone}</Text>
                  </View>
                </View>
              </AnimatedPressable>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
