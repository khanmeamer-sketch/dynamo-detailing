import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Booking,
  CustomerStackParamList,
  CustomerTabParamList,
} from '../../types';
import { getCustomerBookings } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/EmptyState';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, RADIUS, SPACING, formatCurrency } from '../../theme/theme';
import { formatReadableDate } from '../../utils/schedule';

type Props = CompositeScreenProps<
  BottomTabScreenProps<CustomerTabParamList, 'Bookings'>,
  NativeStackScreenProps<CustomerStackParamList>
>;

type FilterTab = 'All' | 'Active' | 'Completed' | 'Closed';

const FILTERS: FilterTab[] = ['All', 'Active', 'Completed', 'Closed'];

export const BookingHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<FilterTab>('All');
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!user || user.role !== 'customer') {
      setBookings([]);
      return;
    }
    const list = await getCustomerBookings(user.id);
    setBookings(list);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadBookings();
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    switch (filter) {
      case 'Active':
        return bookings.filter(
          (b) =>
            b.status === 'Pending' ||
            b.status === 'Accepted' ||
            b.status === 'In Progress'
        );
      case 'Completed':
        return bookings.filter((b) => b.status === 'Completed');
      case 'Closed':
        return bookings.filter(
          (b) => b.status === 'Rejected' || b.status === 'Cancelled'
        );
      default:
        return bookings;
    }
  }, [bookings, filter]);

  if (!user || user.role !== 'customer') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>My Bookings</Text>
          <Text style={styles.subtitle}>Track status & view past washes</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState
            icon="calendar-outline"
            title="Sign in to view bookings"
            subtitle="Log in or register to see your doorstep wash history and live status tracking."
            actionLabel="Login / Register"
            onAction={() =>
              navigation.navigate('CustomerAuth', { initialMode: 'login' })
            }
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>
          {bookings.length} total booking{bookings.length === 1 ? '' : 's'}
        </Text>

        <View style={styles.filterRow}>
          {FILTERS.map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.gold}
            colors={[COLORS.gold]}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              navigation.navigate('BookingDetail', { bookingId: item.id })
            }
            style={styles.card}
          >
            <View style={styles.cardTop}>
              <View>
                <Text style={styles.code}>{item.bookingCode}</Text>
                <Text style={styles.vehicle}>
                  {item.vehicleType}
                  {item.vehicleModel ? ` • ${item.vehicleModel}` : ''}
                </Text>
              </View>
              <StatusBadge status={item.status} compact />
            </View>

            <View style={styles.servicesRow}>
              <MaterialCommunityIcons
                name="shimmer"
                size={14}
                color={COLORS.gold}
              />
              <Text style={styles.servicesText} numberOfLines={1}>
                {item.items.map((i) => i.serviceName).join(', ')}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.metaItem}>
                <Ionicons
                  name="calendar-outline"
                  size={13}
                  color={COLORS.textMuted}
                />
                <Text style={styles.metaText}>
                  {formatReadableDate(item.scheduledDate)} • {item.scheduledTime}
                </Text>
              </View>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.price}>{formatCurrency(item.totalPrice)}</Text>
              <View style={styles.trackRow}>
                <Text style={styles.trackText}>View & Track</Text>
                <Ionicons
                  name="chevron-forward"
                  size={15}
                  color={COLORS.goldLight}
                />
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="car-sport-outline"
            title={filter === 'All' ? 'No bookings yet' : `No ${filter.toLowerCase()} bookings`}
            subtitle={
              filter === 'All'
                ? 'Book your first premium doorstep car wash and track every step right here.'
                : 'Try switching filters to see your other bookings.'
            }
            actionLabel={filter === 'All' ? 'Book Doorstep Wash' : undefined}
            onAction={
              filter === 'All' ? () => navigation.navigate('Book') : undefined
            }
          />
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  filterTextActive: {
    color: COLORS.textOnGold,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  code: {
    color: COLORS.goldLight,
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  vehicle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  servicesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  servicesText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    flex: 1,
  },
  infoRow: {
    marginTop: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  price: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  trackText: {
    color: COLORS.goldLight,
    fontSize: 13,
    fontWeight: '700',
  },
});
