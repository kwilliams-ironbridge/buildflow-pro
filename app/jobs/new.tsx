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
import { ChevronDown, X } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CustomerAvatar } from '@/components/CustomerAvatar';
import { listCustomers, listEstimates, createJob, Customer, Estimate } from '@/utils/api';
import { reportMissing } from '@/utils/formFeedback';

export default function NewJobScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ customer_id?: string; estimate_id?: string }>();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedEstimate, setSelectedEstimate] = useState<Estimate | null>(null);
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
  const [showEstimatePicker, setShowEstimatePicker] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState<Date>(new Date());
  const [scheduledTime, setScheduledTime] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [crewNotes, setCrewNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // On focus, not on mount. This screen stays mounted while the user goes
  // off to create a customer, so a mount-only load would come back to a
  // picker that still says there are none.
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const [custData, estData] = await Promise.all([listCustomers(), listEstimates()]);
      setCustomers(custData);

      // Coming back from "New customer": select the one just created so the
      // user is not asked to find it in a list they have only one entry in.
      if (awaitingNewCustomer.current && custData.length) {
        awaitingNewCustomer.current = false;
        const newest = [...custData].sort((a, b) =>
          String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
        )[0];
        if (newest) setSelectedCustomer(newest);
      }
      setEstimates(estData);
      if (params.customer_id) {
        const found = custData.find(c => c.id === params.customer_id);
        if (found) setSelectedCustomer(found);
      }
      if (params.estimate_id) {
        const found = estData.find(e => e.id === params.estimate_id);
        if (found) {
          setSelectedEstimate(found);
          if (!params.customer_id) {
            const cust = custData.find(c => c.id === found.customer_id);
            if (cust) setSelectedCustomer(cust);
          }
        }
      }
    } catch (e) {
      console.error('[NewJob] Failed to load data', e);
    }
  };

  const customerEstimates = estimates.filter(e => selectedCustomer && e.customer_id === selectedCustomer.id);

  const handleSave = useCallback(async () => {
    console.log('[NewJob] Save pressed', { title, customer: selectedCustomer?.id });
    const newErrors: Record<string, string> = {};
    if (!selectedCustomer) newErrors.customer = 'Select a customer';
    if (!title.trim()) newErrors.title = 'Title is required';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      reportMissing(Object.values(newErrors));
      return;
    }

    setSaving(true);
    try {
      const timeStr = scheduledTime
        ? `${scheduledTime.getHours().toString().padStart(2, '0')}:${scheduledTime.getMinutes().toString().padStart(2, '0')}`
        : undefined;

      const job = await createJob({
        customer_id: selectedCustomer!.id,
        title: title.trim(),
        description: description.trim() || undefined,
        scheduled_date: scheduledDate.toISOString().split('T')[0],
        scheduled_time: timeStr,
        estimate_id: selectedEstimate?.id,
        crew_notes: crewNotes.trim() || undefined,
      });
      console.log('[NewJob] Job created', job.id);
      router.replace(`/jobs/${job.id}` as any);
    } catch (e) {
      console.error('[NewJob] Create failed', e);
      Alert.alert('Save failed', 'Could not create job. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [selectedCustomer, title, description, scheduledDate, scheduledTime, selectedEstimate, crewNotes, router]);

  const dateDisplay = scheduledDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timeDisplay = scheduledTime
    ? scheduledTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : 'Select time...';

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Stack.Screen
        options={{
          title: 'New Job',
          headerLeft: () => (
            <AnimatedPressable onPress={() => { console.log('[NewJob] Cancel'); router.back(); }}>
              <Text style={{ fontSize: 16, color: COLORS.primary }}>Cancel</Text>
            </AnimatedPressable>
          ),
        }}
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 16 }}
      >
        {/* Customer */}
        <View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>
            Customer <Text style={{ color: COLORS.danger }}>*</Text>
          </Text>
          <AnimatedPressable onPress={() => { console.log('[NewJob] Open customer picker'); setShowCustomerPicker(true); }}>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: errors.customer ? COLORS.danger : COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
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
        <View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>
            Job Title <Text style={{ color: COLORS.danger }}>*</Text>
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Kitchen Remodel, Phase 1"
            placeholderTextColor={COLORS.textTertiary}
            style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1.5, borderColor: errors.title ? COLORS.danger : COLORS.border }}
          />
          {errors.title && <Text style={{ fontSize: 13, color: COLORS.danger, marginTop: 4 }}>{errors.title}</Text>}
        </View>

        {/* Description */}
        <View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the work to be done..."
            placeholderTextColor={COLORS.textTertiary}
            multiline
            numberOfLines={3}
            style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, minHeight: 80, textAlignVertical: 'top' }}
          />
        </View>

        {/* Scheduled Date */}
        <View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>
            Scheduled Date <Text style={{ color: COLORS.danger }}>*</Text>
          </Text>
          <AnimatedPressable onPress={() => { console.log('[NewJob] Open date picker'); setShowDatePicker(true); }}>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 15, color: COLORS.text }}>{dateDisplay}</Text>
              <ChevronDown size={16} color={COLORS.textTertiary} />
            </View>
          </AnimatedPressable>
          {showDatePicker && (
            <DateTimePicker
              value={scheduledDate}
              mode="date"
              onChange={(_, date) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (date) { console.log('[NewJob] Date selected', date); setScheduledDate(date); }
              }}
            />
          )}
        </View>

        {/* Scheduled Time */}
        <View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Scheduled Time</Text>
          <AnimatedPressable onPress={() => { console.log('[NewJob] Open time picker'); setShowTimePicker(true); }}>
            <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 15, color: scheduledTime ? COLORS.text : COLORS.textTertiary }}>{timeDisplay}</Text>
              <ChevronDown size={16} color={COLORS.textTertiary} />
            </View>
          </AnimatedPressable>
          {showTimePicker && (
            <DateTimePicker
              value={scheduledTime || new Date()}
              mode="time"
              onChange={(_, time) => {
                setShowTimePicker(Platform.OS === 'ios');
                if (time) { console.log('[NewJob] Time selected', time); setScheduledTime(time); }
              }}
            />
          )}
        </View>

        {/* Linked Estimate */}
        {selectedCustomer && customerEstimates.length > 0 && (
          <View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Linked Estimate (optional)</Text>
            <AnimatedPressable onPress={() => { console.log('[NewJob] Open estimate picker'); setShowEstimatePicker(true); }}>
              <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 15, color: selectedEstimate ? COLORS.text : COLORS.textTertiary }}>
                  {selectedEstimate ? selectedEstimate.title : 'Link an estimate...'}
                </Text>
                <ChevronDown size={16} color={COLORS.textTertiary} />
              </View>
            </AnimatedPressable>
          </View>
        )}

        {/* Crew Notes */}
        <View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>Crew Notes</Text>
          <TextInput
            value={crewNotes}
            onChangeText={setCrewNotes}
            placeholder="Notes for the crew (parking, access, etc.)..."
            placeholderTextColor={COLORS.textTertiary}
            multiline
            numberOfLines={3}
            style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, minHeight: 80, textAlignVertical: 'top' }}
          />
        </View>

        <AnimatedPressable onPress={handleSave} disabled={saving}>
          <View style={{ backgroundColor: saving ? COLORS.textTertiary : COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{saving ? 'Saving...' : 'Schedule Job'}</Text>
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
                console.log(`[NewJob] Customer selected: ${item.id}`);
                setSelectedCustomer(item);
                setSelectedEstimate(null);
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

      {/* Estimate picker modal */}
      <Modal visible={showEstimatePicker} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text }}>Link Estimate</Text>
            <AnimatedPressable onPress={() => setShowEstimatePicker(false)}>
              <X size={22} color={COLORS.textSecondary} />
            </AnimatedPressable>
          </View>
          <FlatList
            data={customerEstimates}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: 16 }}
            renderItem={({ item }) => (
              <AnimatedPressable onPress={() => {
                console.log(`[NewJob] Estimate selected: ${item.id}`);
                setSelectedEstimate(item);
                setShowEstimatePicker(false);
              }}>
                <View style={{ padding: 14, backgroundColor: COLORS.surface, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: selectedEstimate?.id === item.id ? COLORS.primary : COLORS.border }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text }}>{item.title}</Text>
                  <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>${Number(item.total).toLocaleString('en-US')} · {item.status}</Text>
                </View>
              </AnimatedPressable>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
