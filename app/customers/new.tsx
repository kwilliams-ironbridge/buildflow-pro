import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { createCustomer } from '@/utils/api';

interface FormField {
  label: string;
  key: keyof FormData;
  placeholder: string;
  keyboard: 'default' | 'phone-pad' | 'email-address';
  autoCapitalize: 'none' | 'words' | 'sentences';
  required: boolean;
  multiline?: boolean;
}

interface FormData {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

interface FieldErrors {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
}

const FIELDS: FormField[] = [
  { label: 'Full Name', key: 'name', placeholder: 'e.g. John & Jane Smith', keyboard: 'default', autoCapitalize: 'words', required: true },
  { label: 'Phone', key: 'phone', placeholder: 'e.g. (512) 555-0100', keyboard: 'phone-pad', autoCapitalize: 'none', required: true },
  { label: 'Email', key: 'email', placeholder: 'e.g. john@email.com', keyboard: 'email-address', autoCapitalize: 'none', required: true },
  { label: 'Address', key: 'address', placeholder: 'e.g. 123 Main St, Austin, TX 78701', keyboard: 'default', autoCapitalize: 'words', required: true },
  { label: 'Notes', key: 'notes', placeholder: 'Any notes about this customer...', keyboard: 'default', autoCapitalize: 'sentences', required: false, multiline: true },
];

function validate(data: FormData): FieldErrors {
  const errors: FieldErrors = {};
  if (!data.name.trim()) errors.name = 'Name is required';
  if (!data.phone.trim()) errors.phone = 'Phone is required';
  if (!data.email.trim()) errors.email = 'Email is required';
  else if (!/\S+@\S+\.\S+/.test(data.email)) errors.email = 'Enter a valid email address';
  if (!data.address.trim()) errors.address = 'Address is required';
  return errors;
}

export default function NewCustomerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ pick?: string }>();
  const [formData, setFormData] = useState<FormData>({ name: '', phone: '', email: '', address: '', notes: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(new Set());

  const handleBlur = useCallback((key: string) => {
    setTouched(prev => new Set(prev).add(key));
    const newErrors = validate(formData);
    setErrors(newErrors);
  }, [formData]);

  const handleChange = useCallback((key: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    if (touched.has(key)) {
      const newErrors = validate({ ...formData, [key]: value });
      setErrors(newErrors);
    }
  }, [formData, touched]);

  const scroller = useRef<ScrollView>(null);

  const handleSave = useCallback(async () => {
    console.log('[NewCustomer] Save button pressed', formData);
    const allTouched = new Set(FIELDS.map(f => f.key));
    setTouched(allTouched);
    const newErrors = validate(formData);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      // This used to just return. The red text appeared next to fields that
      // were scrolled off the top of the screen behind the keyboard, so from
      // where the user is sitting the Save button simply does nothing. A
      // button that refuses has to say so where the thumb already is.
      console.log('[NewCustomer] Validation failed', newErrors);
      Keyboard.dismiss();
      scroller.current?.scrollTo({ y: 0, animated: true });
      const missing = FIELDS
        .filter(f => newErrors[f.key as keyof FieldErrors])
        .map(f => '\u2022 ' + f.label + ': ' + newErrors[f.key as keyof FieldErrors]);
      Alert.alert(
        missing.length === 1 ? 'One thing is missing' : 'A few things are missing',
        missing.join('\n')
      );
      return;
    }
    setSaving(true);
    try {
      const customer = await createCustomer({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        notes: formData.notes.trim() || undefined,
      });
      console.log('[NewCustomer] Customer created', customer.id);
      // Opened from a Select Customer sheet: go back to the half-written
      // estimate, job or invoice rather than stranding the user on a customer
      // detail screen two steps away from the thing they were building.
      if (params.pick === '1') {
        router.back();
        return;
      }
      router.replace(`/customers/${customer.id}` as any);
    } catch (e) {
      console.error('[NewCustomer] Create failed', e);
      Alert.alert('Save failed', 'Could not create customer. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [formData, router, params.pick]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Stack.Screen
        options={{
          title: 'New Customer',
          headerLeft: () => (
            <AnimatedPressable onPress={() => {
              console.log('[NewCustomer] Cancel pressed');
              router.back();
            }}>
              <Text style={{ fontSize: 16, color: COLORS.primary }}>Cancel</Text>
            </AnimatedPressable>
          ),
        }}
      />

      <ScrollView
        ref={scroller}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      >
        <View style={{ gap: 16 }}>
          {FIELDS.map((field) => {
            const error = errors[field.key as keyof FieldErrors];
            const showError = touched.has(field.key) && error;

            return (
              <View key={field.key}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>
                  {field.label}
                  {field.required && <Text style={{ color: COLORS.danger }}> *</Text>}
                </Text>
                <TextInput
                  value={formData[field.key]}
                  onChangeText={text => handleChange(field.key, text)}
                  onBlur={() => handleBlur(field.key)}
                  placeholder={field.placeholder}
                  placeholderTextColor={COLORS.textTertiary}
                  keyboardType={field.keyboard}
                  autoCapitalize={field.autoCapitalize}
                  multiline={field.multiline}
                  numberOfLines={field.multiline ? 3 : 1}
                  style={{
                    backgroundColor: COLORS.surfaceSecondary,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    fontSize: 15,
                    color: COLORS.text,
                    borderWidth: 1.5,
                    borderColor: showError ? COLORS.danger : COLORS.border,
                    minHeight: field.multiline ? 80 : undefined,
                    textAlignVertical: field.multiline ? 'top' : 'center',
                  }}
                />
                {showError && (
                  <Text style={{ fontSize: 13, color: COLORS.danger, marginTop: 4 }}>{error}</Text>
                )}
              </View>
            );
          })}
        </View>

        <AnimatedPressable onPress={handleSave} disabled={saving} style={{ marginTop: 32 }}>
          <View
            style={{
              backgroundColor: saving ? COLORS.textTertiary : COLORS.primary,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>
              {saving ? 'Saving...' : 'Save Customer'}
            </Text>
          </View>
        </AnimatedPressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
