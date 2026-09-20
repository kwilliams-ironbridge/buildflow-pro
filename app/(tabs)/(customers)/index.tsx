import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Animated,
  TextInput,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Search, Phone, MapPin, Users } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CustomerAvatar } from '@/components/CustomerAvatar';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/SkeletonLoader';
import { listCustomers, Customer } from '@/utils/api';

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

function CustomerRow({ customer, index, onPress }: { customer: Customer; index: number; onPress: () => void }) {
  const addressSnippet = customer.address.split(',').slice(0, 2).join(',');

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
            gap: 14,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <CustomerAvatar name={customer.name} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 3 }} numberOfLines={1}>
              {customer.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
              <Phone size={12} color={COLORS.textTertiary} />
              <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{customer.phone}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MapPin size={12} color={COLORS.textTertiary} />
              <Text style={{ fontSize: 13, color: COLORS.textSecondary }} numberOfLines={1}>{addressSnippet}</Text>
            </View>
          </View>
        </View>
      </AnimatedPressable>
    </AnimatedListItem>
  );
}

export default function CustomersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // useFocusEffect, not useEffect with an empty dep array. This tab stays
  // mounted the whole time the app is open, so a one-shot load meant a
  // customer created on the next screen never appeared in this list. It
  // looked exactly like the save had failed.
  //
  // The old version was also gated on isOnboardingComplete(): when that
  // returned false, loadCustomers() never ran AND setLoading(false) never
  // ran, so the list sat in a permanent loading state showing nothing. A
  // tab does not need to check onboarding; the root layout already does.
  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [])
  );

  const loadCustomers = async () => {
    try {
      const data = await listCustomers();
      setCustomers(data);
    } catch (e) {
      console.error('[Customers] Failed to load', e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddCustomer = useCallback(() => {
    console.log('[Customers] Navigate to new customer');
    router.push('/customers/new');
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={item => item.id}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + 60, marginBottom: 16 }}>
            {/* Search bar */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: COLORS.surface,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: COLORS.border,
                gap: 8,
                marginBottom: 4,
              }}
            >
              <Search size={16} color={COLORS.textTertiary} />
              <TextInput
                value={search}
                onChangeText={(text) => {
                  console.log('[Customers] Search:', text);
                  setSearch(text);
                }}
                placeholder="Search customers..."
                placeholderTextColor={COLORS.textTertiary}
                style={{ flex: 1, fontSize: 15, color: COLORS.text }}
                returnKeyType="search"
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <SkeletonList count={4} />
          ) : search ? (
            <EmptyState
              icon={<Search size={28} color={COLORS.primary} />}
              title="No results found"
              subtitle={`No customers match "${search}"`}
            />
          ) : (
            <EmptyState
              icon={<Users size={28} color={COLORS.primary} />}
              title="No customers yet"
              subtitle="Add your first customer to get started tracking jobs and invoices."
              actionLabel="Add your first customer"
              onAction={handleAddCustomer}
            />
          )
        }
        renderItem={({ item, index }) => (
          <CustomerRow
            customer={item}
            index={index}
            onPress={() => {
              console.log(`[Customers] Navigate to customer ${item.id}`);
              router.push(`/customers/${item.id}` as any);
            }}
          />
        )}
      />

      {/* Header title + add button overlay */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + 12,
          left: 16,
          right: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ fontSize: 30, fontWeight: '700', color: COLORS.text, letterSpacing: -0.5 }}>
          Customers
        </Text>
        <AnimatedPressable onPress={handleAddCustomer}>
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
    </View>
  );
}
