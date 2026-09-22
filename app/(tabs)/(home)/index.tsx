import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Animated,
  Modal,
  TouchableOpacity,
  Pressable,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  TrendingUp,
  Clock,
  FileText,
  Briefcase,
  Plus,
  X,
  ChevronRight,
  Sun,
  Sunset,
  Moon,
  MapPin,
  Calendar,
} from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StatusBadge } from '@/components/StatusBadge';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { getDashboard, DashboardData, Job, Estimate, Invoice } from '@/utils/api';
import { getProfile, greetingName, hasProfile, EMPTY_PROFILE, type ProfileData } from '@/utils/profileStorage';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getGreetingIcon() {
  const hour = new Date().getHours();
  if (hour < 12) return <Sun size={20} color={COLORS.primary} />;
  if (hour < 17) return <Sunset size={20} color={COLORS.primary} />;
  return <Moon size={20} color={COLORS.primary} />;
}

function formatCurrency(amount: number): string {
  if (amount >= 1000) {
    return '$' + (amount / 1000).toFixed(1) + 'k';
  }
  return '$' + Number(amount).toLocaleString('en-US');
}

function formatTime(time?: string): string {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function formatDueDate(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((date.getTime() - now.getTime()) / 86400000);
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  return `Due ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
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

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

function StatCard({ label, value, icon, color, bgColor }: StatCardProps) {
  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        padding: 16,
        flex: 1,
        minWidth: 150,
        borderWidth: 1,
        borderColor: COLORS.border,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)',
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: bgColor,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 12,
        }}
      >
        {icon}
      </View>
      <Text
        style={{
          fontSize: 24,
          fontWeight: '700',
          color,
          letterSpacing: -0.5,
          fontVariant: ['tabular-nums'],
          marginBottom: 4,
        }}
      >
        {value}
      </Text>
      <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' }}>
        {label}
      </Text>
    </View>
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

function EstimateRow({ estimate, index, onPress }: { estimate: Estimate; index: number; onPress: () => void }) {
  const totalDisplay = '$' + Number(estimate.total).toLocaleString('en-US');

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
            flexDirection: 'row',
            alignItems: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 }} numberOfLines={1}>
              {estimate.title}
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary }} numberOfLines={1}>
              {estimate.customer?.name}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.text, fontVariant: ['tabular-nums'] }}>
              {totalDisplay}
            </Text>
            <StatusBadge status={estimate.status} />
          </View>
          <ChevronRight size={16} color={COLORS.textTertiary} style={{ marginLeft: 8 }} />
        </View>
      </AnimatedPressable>
    </AnimatedListItem>
  );
}

function InvoiceRow({ invoice, index, onPress }: { invoice: Invoice; index: number; onPress: () => void }) {
  const balanceDisplay = '$' + Number(invoice.balance_due).toLocaleString('en-US');
  const dueDateDisplay = formatDueDate(invoice.due_date);
  const isOverdue = invoice.status === 'overdue';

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
            borderColor: isOverdue ? 'rgba(220,38,38,0.15)' : COLORS.border,
            flexDirection: 'row',
            alignItems: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 }} numberOfLines={1}>
              {invoice.customer?.name}
            </Text>
            <Text style={{ fontSize: 13, color: isOverdue ? COLORS.danger : COLORS.textSecondary }}>
              {dueDateDisplay}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: isOverdue ? COLORS.danger : COLORS.text, fontVariant: ['tabular-nums'] }}>
              {balanceDisplay}
            </Text>
            <StatusBadge status={invoice.status} />
          </View>
          <ChevronRight size={16} color={COLORS.textTertiary} style={{ marginLeft: 8 }} />
        </View>
      </AnimatedPressable>
    </AnimatedListItem>
  );
}

const FAB_ACTIONS = [
  { label: 'New Estimate', icon: FileText, route: '/estimates/new' },
  { label: 'New Job', icon: Briefcase, route: '/jobs/new' },
  { label: 'New Invoice', icon: TrendingUp, route: '/invoices/new' },
  { label: 'New Customer', icon: Plus, route: '/customers/new' },
] as const;

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fabOpen, setFabOpen] = useState(false);
  const fabScale = useRef(new Animated.Value(0)).current;
  const fabRotate = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  // Reload the dashboard every time Home comes into focus. With a one-shot
  // useEffect the numbers went stale the moment you added a job or an
  // invoice on another screen, which read as "nothing saved".
  //
  // The isOnboardingComplete() gate is gone: when it returned false, neither
  // loadData() nor setLoading(false) ran, leaving the screen loading forever.
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    Animated.timing(headerOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const loadData = async () => {
    try {
      const dashboard = await getDashboard();
      setData(dashboard);
    } catch (e) {
      console.error('[Dashboard] Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleFab = useCallback(() => {
    const opening = !fabOpen;
    console.log(`[Dashboard] FAB ${opening ? 'opened' : 'closed'}`);
    setFabOpen(opening);
    Animated.parallel([
      Animated.spring(fabScale, { toValue: opening ? 1 : 0, useNativeDriver: true, speed: 20, bounciness: 8 }),
      Animated.timing(fabRotate, { toValue: opening ? 1 : 0, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [fabOpen, fabScale, fabRotate]);

  const handleFabAction = useCallback((route: string) => {
    console.log(`[Dashboard] FAB action: ${route}`);
    toggleFab();
    setTimeout(() => router.push(route as any), 150);
  }, [toggleFab, router]);

  const rotateInterpolate = fabRotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });

  // The greeting was hardcoded to "Alex", so every real user was greeted by
  // the sample contractor. Read the saved profile instead.
  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);

  // useFocusEffect, not useEffect: the user edits their profile on another
  // screen and comes straight back here, so this must re-read on every focus.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getProfile().then((p) => { if (alive) setProfile(p); }).catch(() => {});
      return () => { alive = false; };
    }, [])
  );

  const greeting = getGreeting();
  const greetingIcon = getGreetingIcon();
  const revenueDisplay = data ? formatCurrency(data.revenue_this_month) : '$0';
  const outstandingDisplay = data ? formatCurrency(data.total_outstanding) : '$0';
  const jobsWeekDisplay = data ? String(data.jobs_this_week) : '0';
  const openEstimatesDisplay = data ? String(data.open_estimates.length) : '0';

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
      >
        {/* Header */}
        <Animated.View style={{ opacity: headerOpacity, marginBottom: 24, paddingTop: insets.top + 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            {greetingIcon}
            <Text style={{ fontSize: 15, color: COLORS.textSecondary, fontWeight: '500' }}>
              {greeting}
            </Text>
          </View>
          {/* With a name saved this reads "Good morning / Kenyatta". Without
              one, greetingName falls back to the word "there", and the layout
              printed it as a 30 point headline: "Good morning" over a giant
              "there". It looked like the app had failed to load something.
              A brand new user has no name saved by definition, so that was
              the very first thing anyone saw. Give them the setup prompt
              instead, and make it do something. */}
          {hasProfile(profile) ? (
            <Text style={{ fontSize: 30, fontWeight: '700', color: COLORS.text, letterSpacing: -0.5 }}>
              {greetingName(profile)}
            </Text>
          ) : (
            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Add your name and business"
            >
              <Text style={{ fontSize: 30, fontWeight: '700', color: COLORS.text, letterSpacing: -0.5 }}>
                Let&apos;s set you up
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 6 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.primary }}>
                  Add your name and business
                </Text>
                <ChevronRight size={16} color={COLORS.primary} />
              </View>
            </Pressable>
          )}
        </Animated.View>

        {/* Stats Grid */}
        {loading ? (
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 32 }}>
            <View style={{ flex: 1, height: 110, backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border }} />
            <View style={{ flex: 1, height: 110, backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border }} />
          </View>
        ) : (
          <View style={{ gap: 12, marginBottom: 32 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <StatCard
                label="Revenue this month"
                value={revenueDisplay}
                icon={<TrendingUp size={18} color={COLORS.primary} />}
                color={COLORS.primary}
                bgColor={COLORS.primaryMuted}
              />
              <StatCard
                label="Outstanding balance"
                value={outstandingDisplay}
                icon={<Clock size={18} color={COLORS.warning} />}
                color={COLORS.warning}
                bgColor={COLORS.warningMuted}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <StatCard
                label="Jobs this week"
                value={jobsWeekDisplay}
                icon={<Briefcase size={18} color={COLORS.blue} />}
                color={COLORS.blue}
                bgColor={COLORS.blueMuted}
              />
              <StatCard
                label="Open estimates"
                value={openEstimatesDisplay}
                icon={<FileText size={18} color={COLORS.textSecondary} />}
                color={COLORS.text}
                bgColor={COLORS.surfaceSecondary}
              />
            </View>
          </View>
        )}

        {/* Today's Jobs */}
        <View style={{ marginBottom: 32 }}>
          <SectionHeader
            title="Today's Jobs"
            count={data?.todays_jobs.length}
            actionLabel="Schedule"
            onAction={() => {
              console.log('[Dashboard] Navigate to schedule');
              router.push('/(tabs)/(schedule)');
            }}
          />
          {loading ? (
            <SkeletonList count={2} />
          ) : data?.todays_jobs.length === 0 ? (
            <EmptyState
              icon={<Calendar size={28} color={COLORS.primary} />}
              title="No jobs today"
              subtitle="Enjoy the day, or schedule something new."
            />
          ) : (
            data?.todays_jobs.map((job, i) => (
              <JobCard
                key={job.id}
                job={job}
                index={i}
                onPress={() => {
                  console.log(`[Dashboard] Navigate to job ${job.id}`);
                  router.push(`/jobs/${job.id}` as any);
                }}
              />
            ))
          )}
        </View>

        {/* Open Estimates */}
        <View style={{ marginBottom: 32 }}>
          <SectionHeader
            title="Open Estimates"
            count={data?.open_estimates.length}
            actionLabel="New"
            onAction={() => {
              console.log('[Dashboard] Navigate to new estimate');
              router.push('/estimates/new');
            }}
          />
          {loading ? (
            <SkeletonList count={2} />
          ) : data?.open_estimates.length === 0 ? (
            <EmptyState
              icon={<FileText size={28} color={COLORS.primary} />}
              title="No open estimates"
              subtitle="Create an estimate to send to a customer."
              actionLabel="New estimate"
              onAction={() => router.push('/estimates/new')}
            />
          ) : (
            data?.open_estimates.map((est, i) => (
              <EstimateRow
                key={est.id}
                estimate={est}
                index={i}
                onPress={() => {
                  console.log(`[Dashboard] Navigate to estimate ${est.id}`);
                  router.push(`/estimates/${est.id}` as any);
                }}
              />
            ))
          )}
        </View>

        {/* Outstanding Invoices */}
        <View style={{ marginBottom: 32 }}>
          <SectionHeader
            title="Outstanding Invoices"
            count={data?.outstanding_invoices.length}
            actionLabel="New"
            onAction={() => {
              console.log('[Dashboard] Navigate to new invoice');
              router.push('/invoices/new');
            }}
          />
          {loading ? (
            <SkeletonList count={2} />
          ) : data?.outstanding_invoices.length === 0 ? (
            <EmptyState
              icon={<TrendingUp size={28} color={COLORS.primary} />}
              title="No outstanding invoices"
              subtitle="All invoices are paid up. Great work!"
            />
          ) : (
            data?.outstanding_invoices.map((inv, i) => (
              <InvoiceRow
                key={inv.id}
                invoice={inv}
                index={i}
                onPress={() => {
                  console.log(`[Dashboard] Navigate to invoice ${inv.id}`);
                  router.push(`/invoices/${inv.id}` as any);
                }}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      {fabOpen && (
        <Pressable
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.3)' }}
          onPress={toggleFab}
        />
      )}

      {/* FAB Actions */}
      <Animated.View
        style={{
          position: 'absolute',
          bottom: insets.bottom + 100,
          right: 20,
          alignItems: 'flex-end',
          gap: 10,
          opacity: fabScale,
          transform: [{ scale: fabScale }],
          pointerEvents: fabOpen ? 'auto' : 'none',
        }}
      >
        {FAB_ACTIONS.map((action) => {
          const IconComp = action.icon;
          return (
            <AnimatedPressable
              key={action.label}
              onPress={() => handleFabAction(action.route)}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: COLORS.surface,
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text }}>
                  {action.label}
                </Text>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: COLORS.primaryMuted,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconComp size={16} color={COLORS.primary} />
                </View>
              </View>
            </AnimatedPressable>
          );
        })}
      </Animated.View>

      {/* FAB Button */}
      <View
        style={{
          position: 'absolute',
          bottom: insets.bottom + 100,
          right: 20,
        }}
      >
        <AnimatedPressable onPress={toggleFab} scaleValue={0.92}>
          <Animated.View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: COLORS.primary,
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(232,101,26,0.35)',
              transform: [{ rotate: rotateInterpolate }],
            }}
          >
            <Plus size={24} color="#FFFFFF" />
          </Animated.View>
        </AnimatedPressable>
      </View>
    </View>
  );
}
