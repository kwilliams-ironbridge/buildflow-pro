import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Alert,
  Modal,
  Image,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  User,
  MapPin,
  Calendar,
  Clock,
  FileText,
  Plus,
  Camera,
  Trash2,
  X,
} from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { reportMissing } from '@/utils/formFeedback';
import {
  getJob,
  updateJobStatus,
  addJobNote,
  addTimeEntry,
  addJobPhoto,
  JobDetail,
  JobNote,
  TimeEntry,
  JobPhoto,
} from '@/utils/api';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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

function formatTime(time?: string): string {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function formatTimestamp(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [timeForm, setTimeForm] = useState({ worker_name: '', hours: '', date: new Date().toISOString().split('T')[0], notes: '' });
  const [savingTime, setSavingTime] = useState(false);
  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    loadJob();
  }, [id]);

  const loadJob = async () => {
    try {
      const data = await getJob(id);
      setJob(data);
      setPhotos(data.photos);
    } catch (e) {
      console.error(`[JobDetail] Failed to load job ${id}`, e);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = useCallback(async (newStatus: JobDetail['status']) => {
    console.log(`[JobDetail] Update job ${id} status to ${newStatus}`);
    setActionLoading(true);
    try {
      await updateJobStatus(id, newStatus);
      setJob(prev => prev ? { ...prev, status: newStatus } : prev);
    } catch (e) {
      console.error('[JobDetail] Status update failed', e);
      Alert.alert('Error', 'Could not update job status. Please try again.');
    } finally {
      setActionLoading(false);
    }
  }, [id]);

  const handleAddNote = useCallback(async () => {
    if (!noteText.trim()) {
      reportMissing(['Note: type something before adding it']);
      return;
    }
    console.log(`[JobDetail] Add note to job ${id}`, noteText);
    setAddingNote(true);
    try {
      const note = await addJobNote(id, noteText.trim());
      setJob(prev => prev ? { ...prev, notes: [...prev.notes, note] } : prev);
      setNoteText('');
    } catch (e) {
      console.error('[JobDetail] Add note failed', e);
    } finally {
      setAddingNote(false);
    }
  }, [id, noteText]);

  const handleAddTime = useCallback(async () => {
    if (!timeForm.worker_name.trim() || !timeForm.hours) {
      reportMissing([
        !timeForm.worker_name.trim() ? 'Worker name: who did the work' : '',
        !timeForm.hours ? 'Hours: how long it took' : '',
      ]);
      return;
    }
    console.log(`[JobDetail] Add time entry to job ${id}`, timeForm);
    setSavingTime(true);
    try {
      const entry = await addTimeEntry(id, {
        worker_name: timeForm.worker_name.trim(),
        hours: parseFloat(timeForm.hours),
        date: timeForm.date,
        notes: timeForm.notes.trim() || undefined,
      });
      setJob(prev => prev ? { ...prev, time_entries: [...prev.time_entries, entry] } : prev);
      setShowTimeModal(false);
      setTimeForm({ worker_name: '', hours: '', date: new Date().toISOString().split('T')[0], notes: '' });
    } catch (e) {
      console.error('[JobDetail] Add time entry failed', e);
    } finally {
      setSavingTime(false);
    }
  }, [id, timeForm]);

  const handleAddPhoto = useCallback(async () => {
    console.log('[JobDetail] Add photo button pressed');
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library to add photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      console.log('[JobDetail] Photo selected, uploading...', asset.uri);
      setUploadingPhoto(true);
      try {
        const mimeType = asset.mimeType || 'image/jpeg';
        const base64 = asset.base64 || '';
        const photo = await addJobPhoto(id, {
          base64,
          contentType: mimeType,
          type: 'progress',
        });
        console.log('[JobDetail] Photo uploaded', photo.id);
        setPhotos(prev => [...prev, photo]);
      } catch (e) {
        console.error('[JobDetail] Photo upload failed', e);
        Alert.alert('Error', 'Could not upload photo. Please try again.');
      } finally {
        setUploadingPhoto(false);
      }
    }
  }, [id]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <Stack.Screen options={{ title: 'Job' }} />
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16 }}>
          <SkeletonList count={3} />
        </ScrollView>
      </View>
    );
  }

  if (!job) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ title: 'Job' }} />
        <Text style={{ color: COLORS.textSecondary }}>Job not found</Text>
      </View>
    );
  }

  const timeDisplay = formatTime(job.scheduled_time);
  const dateDisplay = formatDate(job.scheduled_date);
  const totalHours = job.time_entries.reduce((sum, e) => sum + e.hours, 0);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen options={{ title: job.title }} />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      >
        {/* Info card */}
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
            <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text, flex: 1, marginRight: 12 }}>
              {job.title}
            </Text>
            <StatusBadge status={job.status} size="md" />
          </View>

          {job.description ? (
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 16 }}>
              {job.description}
            </Text>
          ) : null}

          <View style={{ gap: 10 }}>
            {job.customer && (
              <AnimatedPressable onPress={() => {
                console.log(`[JobDetail] Navigate to customer ${job.customer_id}`);
                router.push(`/customers/${job.customer_id}` as any);
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <User size={14} color={COLORS.textTertiary} />
                  <Text style={{ fontSize: 14, color: COLORS.primary, fontWeight: '500' }}>{job.customer.name}</Text>
                </View>
              </AnimatedPressable>
            )}
            {job.customer?.address && (
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <MapPin size={14} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary, flex: 1 }}>{job.customer.address}</Text>
              </View>
            )}
            {/* "Scheduled" and "Created" are both named. A lone date on a job
                screen is ambiguous, and the two are rarely the same day. */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Calendar size={14} color={COLORS.textTertiary} />
              <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>Scheduled {dateDisplay}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Calendar size={14} color={COLORS.textTertiary} />
              <Text style={{ fontSize: 14, color: COLORS.textTertiary }}>
                Created {formatDateTime(job.created_at)}
              </Text>
            </View>
            {/* Scheduled is the plan. These two are what actually happened,
                and they are what an hours dispute turns on. */}
            {job.started_at ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Clock size={14} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                  Started {formatDateTime(job.started_at)}
                </Text>
              </View>
            ) : null}
            {job.completed_at ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Clock size={14} color={COLORS.accent} />
                <Text style={{ fontSize: 14, color: COLORS.accent, fontWeight: '600' }}>
                  Completed {formatDateTime(job.completed_at)}
                </Text>
              </View>
            ) : null}
            {timeDisplay ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Clock size={14} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>{timeDisplay}</Text>
              </View>
            ) : null}
            {job.crew_notes ? (
              <View style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 10, padding: 12, marginTop: 4 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.primary, marginBottom: 4 }}>CREW NOTES</Text>
                <Text style={{ fontSize: 14, color: COLORS.text, lineHeight: 20 }}>{job.crew_notes}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Daily Notes */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader title="Daily Notes" count={job.notes.length} />
          {job.notes.length === 0 ? (
            <View style={{ backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 10 }}>
              <Text style={{ fontSize: 14, color: COLORS.textTertiary, textAlign: 'center' }}>No notes yet</Text>
            </View>
          ) : (
            job.notes.map((note: JobNote) => (
              <View key={note.id} style={{ backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border }}>
                <Text style={{ fontSize: 15, color: COLORS.text, lineHeight: 22, marginBottom: 6 }}>{note.content}</Text>
                <Text style={{ fontSize: 12, color: COLORS.textTertiary }}>{formatTimestamp(note.created_at)}</Text>
              </View>
            ))
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <TextInput
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Add a note..."
              placeholderTextColor={COLORS.textTertiary}
              multiline
              style={{ flex: 1, backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, minHeight: 44 }}
            />
            <AnimatedPressable onPress={handleAddNote} disabled={!noteText.trim() || addingNote}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: noteText.trim() ? COLORS.primary : COLORS.surfaceSecondary, alignItems: 'center', justifyContent: 'center' }}>
                <Plus size={20} color={noteText.trim() ? '#FFFFFF' : COLORS.textTertiary} />
              </View>
            </AnimatedPressable>
          </View>
        </View>

        {/* Time Tracking */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            title="Time Tracking"
            count={job.time_entries.length}
            actionLabel="Log Time"
            onAction={() => {
              console.log('[JobDetail] Open time log modal');
              setShowTimeModal(true);
            }}
          />
          {job.time_entries.length === 0 ? (
            <EmptyState
              icon={<Clock size={24} color={COLORS.primary} />}
              title="No time logged"
              subtitle="Track hours worked on this job."
            />
          ) : (
            <>
              {job.time_entries.map((entry: TimeEntry) => (
                <View key={entry.id} style={{ backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text }}>{entry.worker_name}</Text>
                    <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{formatDate(entry.date)}{entry.notes ? ` · ${entry.notes}` : ''}</Text>
                  </View>
                  <View style={{ backgroundColor: COLORS.primaryMuted, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.primary }}>{entry.hours}h</Text>
                  </View>
                </View>
              ))}
              <View style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.textSecondary }}>Total hours</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.text }}>{totalHours}h</Text>
              </View>
            </>
          )}
        </View>

        {/* Photos */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            title="Photos"
            count={photos.length}
            actionLabel={uploadingPhoto ? "Uploading..." : "Add Photo"}
            onAction={uploadingPhoto ? undefined : handleAddPhoto}
          />
          {photos.length === 0 ? (
            <EmptyState
              icon={<Camera size={24} color={COLORS.primary} />}
              title="No photos yet"
              subtitle="Document before, during, and after the job."
              actionLabel={uploadingPhoto ? "Uploading..." : "Add photo"}
              onAction={uploadingPhoto ? undefined : handleAddPhoto}
            />
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {photos.map((photo: JobPhoto) => (
                <View key={photo.id} style={{ width: '31%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
                  <Image source={{ uri: photo.url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  <View style={{ position: 'absolute', bottom: 4, left: 4, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: '#FFFFFF', textTransform: 'capitalize' }}>{photo.type}</Text>
                  </View>
                </View>
              ))}
            </View>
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
        {job.status === 'scheduled' && (
          <AnimatedPressable onPress={() => handleStatusUpdate('in_progress')} disabled={actionLoading}>
            <View style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>
                {actionLoading ? 'Updating...' : 'Start Job'}
              </Text>
            </View>
          </AnimatedPressable>
        )}
        {job.status === 'in_progress' && (
          <AnimatedPressable onPress={() => handleStatusUpdate('completed')} disabled={actionLoading}>
            <View style={{ backgroundColor: COLORS.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>
                {actionLoading ? 'Updating...' : 'Complete Job'}
              </Text>
            </View>
          </AnimatedPressable>
        )}
        {job.status === 'completed' && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, backgroundColor: COLORS.accentMuted, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.accent }}>Completed</Text>
            </View>
            <AnimatedPressable
              style={{ flex: 1 }}
              onPress={() => {
                console.log(`[JobDetail] Create invoice from job ${id}`);
                router.push({ pathname: '/invoices/new', params: { job_id: id, customer_id: job.customer_id } });
              }}
            >
              <View style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>Create Invoice</Text>
              </View>
            </AnimatedPressable>
          </View>
        )}
      </View>

      {/* Time entry modal */}
      <Modal visible={showTimeModal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text }}>Log Time</Text>
            <AnimatedPressable onPress={() => setShowTimeModal(false)}>
              <X size={22} color={COLORS.textSecondary} />
            </AnimatedPressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
            {[
              { label: 'Worker Name', key: 'worker_name', placeholder: 'e.g. Alex Johnson', keyboard: 'default' as const },
              { label: 'Hours', key: 'hours', placeholder: 'e.g. 8', keyboard: 'numeric' as const },
              { label: 'Date', key: 'date', placeholder: 'YYYY-MM-DD', keyboard: 'default' as const },
              { label: 'Notes', key: 'notes', placeholder: 'Optional notes...', keyboard: 'default' as const },
            ].map(field => (
              <View key={field.key}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 }}>{field.label}</Text>
                <TextInput
                  value={timeForm[field.key as keyof typeof timeForm]}
                  onChangeText={text => setTimeForm(prev => ({ ...prev, [field.key]: text }))}
                  placeholder={field.placeholder}
                  placeholderTextColor={COLORS.textTertiary}
                  keyboardType={field.keyboard}
                  style={{ backgroundColor: COLORS.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border }}
                />
              </View>
            ))}
            <AnimatedPressable onPress={handleAddTime} disabled={savingTime || !timeForm.worker_name.trim() || !timeForm.hours}>
              <View style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 8 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{savingTime ? 'Saving...' : 'Log Time'}</Text>
              </View>
            </AnimatedPressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
