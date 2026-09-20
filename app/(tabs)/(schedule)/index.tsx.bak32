import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Animated,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Clock, MapPin, Calendar } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { listJobs, Job } from '@/utils/api';
import { isOnboardingComplete } from '@/utils/onboardingStorage';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getWeekDays(referenceDate: Date): Date[] {
  const days: Date[] = [];
  const start = new Date(referenceDate);
  start.setDate(start.getDate() - start.getDay()); // Sunday
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

function toDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatTime(time?: string): string {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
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

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

function JobCard({ job, index, onPress }: { job: Job; index: number; onPress: () => void }) {
  const timeDisplay = formatTime(job.scheduled_time);
  const addressDisplay = job.customer?.address || '';

  return (
    <AnimatedListItem index={index}>
      <AnimatedPressable onPress={onPress}>
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: 14,
            padding: 16,
            marginBottom: 10,
            borderWidth: 1,
            borderColor: COLORS.border,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 }} numberOfLines={1}>
                {job.title}
              </Text>
              <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' }} numberOfLines={1}>
                {job.customer?.name}
              </Text>
            </View>
            <StatusBadge status={job.status} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {timeDisplay ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Clock size={13} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{timeDisplay}</Text>
              </View>
            ) : null}
            {addressDisplay ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                <MapPin size={13} color={COLORS.textTertiary} />
                <Text style={{ fontSize: 13, color: COLORS.textSecondary }} numberOfLines={1}>{addressDisplay}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </AnimatedPressable>
    </AnimatedListItem>
  );
}

export default function ScheduleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(toDateString(today));
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const weekDays = getWeekDays(today);

  useEffect(() => {
    isOnboardingComplete().then(complete => {
      if (complete) {
        loadJobs();
      }
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const loadJobs = async () => {
    try {
      const data = await listJobs();
      setAllJobs(data);
    } catch (e) {
      console.error('[Schedule] Failed to load jobs', e);
    } finally {
      setLoading(false);
    }
  };

  const jobsForDay = allJobs.filter(j => j.scheduled_date === selectedDate && j.status !== 'cancelled');

  const selectedDateObj = new Date(selectedDate + 'T12:00:00');
  const monthLabel = MONTH_NAMES[selectedDateObj.getMonth()];
  const yearLabel = selectedDateObj.getFullYear();

  const handleAddJob = useCallback(() => {
    console.log('[Schedule] Navigate to new job');
    router.push('/jobs/new');
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Fixed header area */}
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 12,
          backgroundColor: COLORS.background,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <View>
            <Text style={{ fontSize: 30, fontWeight: '700', color: COLORS.text, letterSpacing: -0.5 }}>
              Schedule
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginTop: 2 }}>
              {monthLabel} {yearLabel}
            </Text>
          </View>
          <AnimatedPressable onPress={handleAddJob}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: COLORS.primary,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(232,101,26,0.35)',
              }}
            >
              <Plus size={20} color="#FFFFFF" />
            </View>
          </AnimatedPressable>
        </View>

        {/* Week strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {weekDays.map((day) => {
            const dateStr = toDateString(day);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === toDateString(today);
            const dayName = DAY_NAMES[day.getDay()];
            const dayNum = day.getDate();
            const jobCount = allJobs.filter(j => j.scheduled_date === dateStr && j.status !== 'cancelled').length;

            return (
              <AnimatedPressable
                key={dateStr}
                onPress={() => {
                  console.log(`[Schedule] Selected date: ${dateStr}`);
                  setSelectedDate(dateStr);
                }}
              >
                <View
                  style={{
                    width: 52,
                    paddingVertical: 10,
                    borderRadius: 14,
                    alignItems: 'center',
                    backgroundColor: isSelected ? COLORS.primary : isToday ? COLORS.primaryMuted : COLORS.surface,
                    borderWidth: 1,
                    borderColor: isSelected ? COLORS.primary : COLORS.border,
                    gap: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: isSelected ? 'rgba(255,255,255,0.8)' : COLORS.textSecondary,
                      letterSpacing: 0.5,
                    }}
                  >
                    {dayName}
                  </Text>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: isSelected ? '#FFFFFF' : isToday ? COLORS.primary : COLORS.text,
                    }}
                  >
                    {dayNum}
                  </Text>
                  {jobCount > 0 && (
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: isSelected ? 'rgba(255,255,255,0.7)' : COLORS.primary,
                      }}
                    />
                  )}
                </View>
              </AnimatedPressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Job list */}
      <FlatList
        data={loading ? [] : jobsForDay}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 12 }}
        ListEmptyComponent={
          loading ? (
            <SkeletonList count={3} />
          ) : (
            <EmptyState
              icon={<Calendar size={28} color={COLORS.primary} />}
              title="No jobs scheduled"
              subtitle="Nothing on the books for this day."
              actionLabel="Schedule a job"
              onAction={handleAddJob}
            />
          )
        }
        renderItem={({ item, index }) => (
          <JobCard
            job={item}
            index={index}
            onPress={() => {
              console.log(`[Schedule] Navigate to job ${item.id}`);
              router.push(`/jobs/${item.id}` as any);
            }}
          />
        )}
      />
    </View>
  );
}
