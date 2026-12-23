import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Booking, CustomerSummary } from '../../types';
import {
  getAllCustomersWithStats,
  getCustomerBookings,
} from '../../database/db';
import { EmptyState } from '../../components/EmptyState';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, RADIUS, SPACING, formatCurrency } from '../../theme/theme';
import { formatReadableDate, formatTimestamp } from '../../utils/schedule';

export const AdminCustomersScreen: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);
  const [customerBookings, setCustomerBookings] = useState<Booking[]>([]);

  const loadCustomers = useCallback(async () => {
    const list = await getAllCustomersWithStats();
    setCustomers(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [loadCustomers])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadCustomers();
    } finally {
      setRefreshing(false);
    }
  };

  const openCustomerDetails = async (cust: CustomerSummary) => {
    setSelectedCustomer(cust);
    const bookings = await getCustomerBookings(cust.id);
    setCustomerBookings(bookings);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ADMIN PANEL</Text>
        <Text style={styles.title}>Customers</Text>
        <Text style={styles.subtitle}>
          {customers.length} registered customer{customers.length === 1 ? '' : 's'}
        </Text>
      </View>

      <FlatList
        data={customers}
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
            onPress={() => openCustomerDetails(item)}
            style={styles.card}
          >
            <View style={styles.cardTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.name.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>+91 {item.mobile}</Text>
                {item.email ? <Text style={styles.meta}>{item.email}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.gold} />
            </View>

            {item.defaultAddress ? (
              <View style={styles.addressRow}>
                <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
                <Text style={styles.addressText} numberOfLines={1}>
                  {item.defaultAddress}
                </Text>
              </View>
            ) : null}

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statVal}>{item.totalBookings}</Text>
                <Text style={styles.statLabel}>Bookings</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statVal}>{item.completedBookings}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: COLORS.goldLight }]}>
                  {formatCurrency(item.totalSpend)}
                </Text>
                <Text style={styles.statLabel}>Total Value</Text>
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No customers yet"
            subtitle="Registered customer profiles and their booking history will appear here."
          />
        }
      />

      {/* Customer Detail Modal */}
      <Modal
        visible={!!selectedCustomer}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedCustomer(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>CUSTOMER DETAILS</Text>
                <Text style={styles.modalTitle}>{selectedCustomer?.name}</Text>
              </View>
              <Pressable onPress={() => setSelectedCustomer(null)} hitSlop={10}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </Pressable>
            </View>

            {selectedCustomer && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.infoCard}>
                  <Text style={styles.infoLine}>
                    Mobile: <Text style={styles.infoStrong}>+91 {selectedCustomer.mobile}</Text>
                  </Text>
                  {selectedCustomer.email ? (
                    <Text style={styles.infoLine}>
                      Email: <Text style={styles.infoStrong}>{selectedCustomer.email}</Text>
                    </Text>
                  ) : null}
                  <Text style={styles.infoLine}>
                    Address:{' '}
                    <Text style={styles.infoStrong}>
                      {selectedCustomer.defaultAddress || 'Not saved yet'}
                    </Text>
                  </Text>
                  <Text style={styles.infoLine}>
                    Joined:{' '}
                    <Text style={styles.infoStrong}>
                      {formatTimestamp(selectedCustomer.createdAt)}
                    </Text>
                  </Text>
                </View>

                <Text style={styles.sectionLabel}>
                  Booking History ({customerBookings.length})
                </Text>

                {customerBookings.length === 0 ? (
                  <Text style={styles.emptyHistory}>
                    This customer has not made any bookings yet.
                  </Text>
                ) : (
                  customerBookings.map((b) => (
                    <View key={b.id} style={styles.historyCard}>
                      <View style={styles.historyTop}>
                        <Text style={styles.historyCode}>{b.bookingCode}</Text>
                        <StatusBadge status={b.status} compact />
                      </View>
                      <Text style={styles.historyMeta}>
                        {b.vehicleType} • {formatReadableDate(b.scheduledDate)} •{' '}
                        {b.scheduledTime}
                      </Text>
                      <Text style={styles.historyServices}>
                        {b.items.map((i) => i.serviceName).join(', ')}
                      </Text>
                      <Text style={styles.historyPrice}>
                        {formatCurrency(b.totalPrice)}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 1,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    marginTop: 2,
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
    padding: 15,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.goldLight,
    fontSize: 18,
    fontWeight: '800',
  },
  name: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    marginTop: 1,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  addressText: {
    color: COLORS.textMuted,
    fontSize: 12,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.bgElevated,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
    marginBottom: 16,
  },
  infoLine: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  infoStrong: {
    color: COLORS.text,
    fontWeight: '600',
  },
  sectionLabel: {
    color: COLORS.goldLight,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  emptyHistory: {
    color: COLORS.textMuted,
    fontSize: 13,
    paddingVertical: 14,
  },
  historyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    marginBottom: 10,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyCode: {
    color: COLORS.goldLight,
    fontSize: 13.5,
    fontWeight: '800',
  },
  historyMeta: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 5,
  },
  historyServices: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  historyPrice: {
    color: COLORS.goldLight,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 6,
  },
});
