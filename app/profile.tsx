import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { deleteAllData } from '@/utils/api';
import { clearAllUserData } from '@/utils/onboardingStorage';
import { clearProfile } from '@/utils/profileStorage';
import { getProfile, saveProfile, ProfileData, EMPTY_PROFILE } from '@/utils/profileStorage';

interface FieldRowProps {
  label: string;
  value: string;
  isLast?: boolean;
  onEdit: () => void;
}

function FieldRow({ label, value, isLast, onEdit }: FieldRowProps) {
  return (
    <AnimatedPressable onPress={onEdit}>
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 18,
          minHeight: 48,
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: COLORS.divider,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: COLORS.textTertiary, marginBottom: 2, fontWeight: '500' }}>
            {label}
          </Text>
          <Text style={{ fontSize: 15, color: COLORS.text, fontWeight: '500' }}>
            {value}
          </Text>
        </View>
        <Pencil size={16} color={COLORS.textTertiary} />
      </View>
    </AnimatedPressable>
  );
}

// Derive initials from full name for the avatar
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Profile state — loaded from storage on mount
  // Start EMPTY, not with sample data. Seeding this with a fake contractor
  // meant the sample name flashed on every mount and stuck whenever the
  // storage read failed.
  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);

  // Edit modal state
  const [editingField, setEditingField] = useState<keyof ProfileData | null>(null);
  const [editingValue, setEditingValue] = useState('');

  // Load profile from storage on mount
  useEffect(() => {
    console.log('[Profile] Loading profile from storage');
    getProfile().then((data) => {
      console.log('[Profile] Profile loaded:', data);
      setProfile(data);
    }).catch((err) => {
      console.log('[Profile] Failed to load profile:', err);
    });
  }, []);

  const fieldDefs: { key: keyof ProfileData; label: string }[] = [
    { key: 'fullName', label: 'Full Name' },
    { key: 'businessName', label: 'Business Name' },
    { key: 'role', label: 'Role' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
  ];

  function handleEdit(key: keyof ProfileData) {
    console.log('[Profile] Edit field pressed:', key);
    setEditingField(key);
    setEditingValue(profile[key]);
  }

  function handleEditConfirm() {
    console.log('[Profile] Edit confirmed for field:', editingField, 'value:', editingValue.trim());
    if (editingField) {
      setProfile((prev) => ({ ...prev, [editingField]: editingValue.trim() }));
    }
    setEditingField(null);
    setEditingValue('');
  }

  function handleEditCancel() {
    console.log('[Profile] Edit cancelled for field:', editingField);
    setEditingField(null);
    setEditingValue('');
  }

  async function handleSave() {
    console.log('[Profile] Save Changes pressed, saving profile:', profile);
    setSaving(true);
    try {
      await saveProfile(profile);
      console.log('[Profile] Profile saved successfully');
      Alert.alert('Profile saved!', 'Your profile has been updated.');
    } catch (err) {
      console.log('[Profile] Save failed:', err);
      Alert.alert('Save failed', 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function handleBack() {
    console.log('[Profile] Back button pressed');
    router.back();
  }

  function handleDeleteAccount() {
    console.log('[Profile] Delete Account pressed');
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This will permanently remove all your data including jobs, customers, estimates, and invoices. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'This is permanent and irreversible. All your BuildFlow data will be deleted immediately.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete Everything',
                  style: 'destructive',
                  onPress: async () => {
                    console.log('[Profile] Delete account confirmed, deleting all data');
                    setDeleting(true);
                    try {
                      await deleteAllData();
                      await clearAllUserData();
                      // The profile lives in its own keychain entry. Without
                      // this the wipe left the user's name and initials behind.
                      await clearProfile();
                      // Blank the form on screen too, so nothing of the old
                      // profile is still visible during the navigation.
                      setProfile(EMPTY_PROFILE);
                      console.log('[Profile] All data deleted, redirecting to onboarding');
                      router.replace('/onboarding');
                    } catch (err) {
                      console.log('[Profile] Delete account failed:', err);
                      setDeleting(false);
                      Alert.alert(
                        'Deletion Failed',
                        'Something went wrong while deleting your account. Please try again or contact support@buildflow.app.'
                      );
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  }

  const editingLabel = editingField
    ? fieldDefs.find((f) => f.key === editingField)?.label ?? ''
    : '';

  const initials = getInitials(profile.fullName);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingBottom: 12,
          paddingHorizontal: 16,
          backgroundColor: COLORS.surface,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <AnimatedPressable onPress={handleBack}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              backgroundColor: COLORS.surfaceSecondary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={18} color={COLORS.text} />
          </View>
        </AnimatedPressable>
        <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, letterSpacing: -0.3 }}>
          Profile
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 }}
      >
        {/* Avatar */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: COLORS.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 30, fontWeight: '700', color: '#fff' }}>
              {initials}
            </Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 2 }}>
            {profile.fullName}
          </Text>
          <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
            {profile.role}
          </Text>
        </View>

        {/* Fields card */}
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: COLORS.border,
            overflow: 'hidden',
            marginBottom: 24,
          }}
        >
          {fieldDefs.map((field, index) => (
            <FieldRow
              key={field.key}
              label={field.label}
              value={profile[field.key]}
              isLast={index === fieldDefs.length - 1}
              onEdit={() => handleEdit(field.key)}
            />
          ))}
        </View>

        {/* Save button */}
        <AnimatedPressable onPress={saving ? undefined : handleSave}>
          <View
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: 'center',
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>
                Save Changes
              </Text>
            )}
          </View>
        </AnimatedPressable>

        {/* Danger Zone */}
        <View style={styles.dangerSection}>
          <Text style={styles.dangerSectionTitle}>Danger Zone</Text>
          <View style={styles.dangerCard}>
            <AnimatedPressable onPress={deleting ? undefined : handleDeleteAccount}>
              <View style={styles.deleteRow}>
                <View style={styles.deleteIconWrap}>
                  {deleting
                    ? <ActivityIndicator size="small" color="#D93025" />
                    : <Trash2 size={18} color={COLORS.danger} />
                  }
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deleteLabel}>
                    {deleting ? 'Deleting…' : 'Delete Account'}
                  </Text>
                  <Text style={styles.deleteSubLabel}>
                    Permanently remove your account and all data
                  </Text>
                </View>
              </View>
            </AnimatedPressable>
          </View>
        </View>
      </ScrollView>

      {/* Edit field modal */}
      <Modal
        visible={editingField !== null}
        transparent
        animationType="fade"
        onRequestClose={handleEditCancel}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={handleEditCancel}
          >
            {/* audit-ok: swallows the tap so it does not close the modal */}
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Edit {editingLabel}</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editingValue}
                  onChangeText={setEditingValue}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleEditConfirm}
                  placeholderTextColor={COLORS.textTertiary}
                  placeholder={editingLabel}
                  keyboardType={
                    editingField === 'email'
                      ? 'email-address'
                      : editingField === 'phone'
                      ? 'phone-pad'
                      : 'default'
                  }
                  autoCapitalize={
                    editingField === 'email' ? 'none' : 'words'
                  }
                />
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={styles.modalCancelBtn} onPress={handleEditCancel}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalSaveBtn} onPress={handleEditConfirm}>
                    <Text style={styles.modalSaveText}>Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  dangerSection: {
    marginTop: 32,
  },
  dangerSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  dangerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F5C2C2',
    overflow: 'hidden',
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 18,
    minHeight: 48,
    gap: 14,
  },
  deleteIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FEE8E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.danger,
    marginBottom: 2,
  },
  deleteSubLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 24,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: COLORS.surfaceSecondary ?? COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 16,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 16,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
