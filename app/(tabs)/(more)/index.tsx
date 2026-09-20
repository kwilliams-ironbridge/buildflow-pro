import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Linking,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FileText,
  Receipt,
  User,
  Bell,
  HelpCircle,
  ChevronRight,
  Zap,
  Trash2,
} from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CustomerAvatar } from '@/components/CustomerAvatar';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { getProfile, displayName, type ProfileData, EMPTY_PROFILE } from '@/utils/profileStorage';
import { appVersionLabel } from '@/utils/appVersion';

interface MenuRowProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  isLast?: boolean;
}

function MenuRow({ icon, label, onPress, isLast }: MenuRowProps) {
  return (
    <AnimatedPressable onPress={onPress}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 14,
          gap: 14,
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: COLORS.divider,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: COLORS.surfaceSecondary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: COLORS.text }}>
          {label}
        </Text>
        <ChevronRight size={16} color={COLORS.textTertiary} />
      </View>
    </AnimatedPressable>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 24 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: COLORS.textSecondary,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          marginBottom: 8,
          paddingHorizontal: 4,
        }}
      >
        {title}
      </Text>
      <View
        style={{
          backgroundColor: COLORS.surface,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: COLORS.border,
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function MoreScreen() {
  // The profile card used to be hardcoded to the sample contractor, so a real
  // user's own name never appeared here no matter what they saved. Read it.
  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);

  // useFocusEffect, not useEffect: the user edits their profile on the next
  // screen and comes straight back here, so this must re-read on every focus.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getProfile()
        .then((p) => { if (alive) setProfile(p); })
        .catch(() => {});
      return () => { alive = false; };
    }, [])
  );

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isSubscribed } = useSubscription();

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
      >
        {/* Header */}
        <View style={{ paddingTop: insets.top + 16, marginBottom: 28 }}>
          <Text style={{ fontSize: 30, fontWeight: '700', color: COLORS.text, letterSpacing: -0.5, marginBottom: 20 }}>
            More
          </Text>

          {/* Profile card */}
          <AnimatedPressable onPress={() => {
            console.log('[More] Profile card tapped — navigating to profile');
            router.push('/profile' as any);
          }}>
            <View
              style={{
                backgroundColor: COLORS.surface,
                borderRadius: 16,
                padding: 20,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 16,
                borderWidth: 1,
                borderColor: COLORS.border,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <CustomerAvatar name={displayName(profile)} size={56} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 2 }}>
                  {displayName(profile)}
                </Text>
                <Text style={{ fontSize: 14, color: COLORS.textSecondary }}>
                  {profile.role.trim() || 'Tap to add your details'}
                </Text>
              </View>
              <ChevronRight size={16} color={COLORS.textTertiary} />
            </View>
          </AnimatedPressable>
        </View>

        {/* Upgrade to Pro banner — only shown when not subscribed */}
        {!isSubscribed && (
          <AnimatedPressable
            onPress={() => {
              console.log('[More] Upgrade to Pro tapped — navigating to paywall');
              router.push({ pathname: '/paywall', params: { from: 'settings' } } as any);
            }}
          >
            <View
              style={{
                backgroundColor: COLORS.primary,
                borderRadius: 16,
                padding: 20,
                marginBottom: 24,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Zap size={22} color="#fff" fill="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 2 }}>
                  Upgrade to Pro
                </Text>
                <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
                  Unlimited jobs, invoices & analytics
                </Text>
              </View>
              <ChevronRight size={18} color="rgba(255,255,255,0.8)" />
            </View>
          </AnimatedPressable>
        )}

        {/* Business section */}
        <SectionCard title="Business">
          <MenuRow
            icon={<FileText size={18} color={COLORS.primary} />}
            label="Estimates"
            onPress={() => {
              console.log('[More] Navigate to estimates list');
              router.push('/estimates/list' as any);
            }}
          />
          <MenuRow
            icon={<Receipt size={18} color={COLORS.accent} />}
            label="Invoices"
            onPress={() => {
              console.log('[More] Navigate to invoices list');
              router.push('/invoices/list' as any);
            }}
            isLast
          />
        </SectionCard>

        {/* Account section */}
        <SectionCard title="Account">
          <MenuRow
            icon={<User size={18} color={COLORS.blue} />}
            label="Profile"
            onPress={() => {
              console.log('[More] Navigate to profile');
              router.push('/profile' as any);
            }}
          />
          <MenuRow
            icon={<Zap size={18} color={isSubscribed ? (COLORS.success ?? '#34C759') : COLORS.primary} />}
            label={isSubscribed ? 'Manage Subscription' : 'Upgrade to Pro'}
            onPress={() => {
              if (isSubscribed) {
                console.log('[More] Manage Subscription tapped — opening Apple subscriptions URL');
                Linking.openURL('https://apps.apple.com/account/subscriptions');
              } else {
                console.log('[More] Upgrade to Pro (Account row) tapped — navigating to paywall');
                router.push({ pathname: '/paywall', params: { from: 'settings' } } as any);
              }
            }}
          />
          <MenuRow
            icon={<Bell size={18} color={COLORS.warning} />}
            label="Notifications"
            onPress={() => {
              console.log('[More] Navigate to notifications');
              router.push('/notifications' as any);
            }}
          />
          <MenuRow
            icon={<HelpCircle size={18} color={COLORS.textSecondary} />}
            label="Help & Support"
            onPress={() => {
              console.log('[More] Navigate to help');
              router.push('/help' as any);
            }}
            isLast
          />
        </SectionCard>

        {/* Danger Zone section */}
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '600',
              color: COLORS.textSecondary,
              letterSpacing: 0.5,
              textTransform: 'uppercase',
              marginBottom: 8,
              paddingHorizontal: 4,
            }}
          >
            Danger Zone
          </Text>
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#F5C2C2',
              overflow: 'hidden',
            }}
          >
            <AnimatedPressable
              onPress={() => {
                console.log('[More] Navigate to profile for account deletion');
                router.push('/profile' as any);
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  gap: 14,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: '#FEE8E8',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={18} color="#D93025" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: '#D93025', marginBottom: 2 }}>
                    Erase All Data
                  </Text>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                    Permanently delete every customer, job, estimate and invoice on this device
                  </Text>
                </View>
                <ChevronRight size={16} color={COLORS.textTertiary} />
              </View>
            </AnimatedPressable>
          </View>
        </View>

        {/* Version */}
        <Text style={{ textAlign: 'center', fontSize: 13, color: COLORS.textTertiary, marginTop: 8 }}>
          {appVersionLabel()}
        </Text>
      </ScrollView>
    </View>
  );
}
