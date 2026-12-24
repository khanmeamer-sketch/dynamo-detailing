import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Booking, BookingStatus, DashboardStats } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  getAllBookings,
  subscribeAllBookings,
  updateBookingStatus,
} from '../../database/db';
import {
  getNotificationPermission,
  requestOrderAlertPermission,
} from '../../utils/orderAlerts';
import {
  buildCustomerStatusMessage,
  openWhatsApp,
} from '../../utils/whatsapp';
import { EmptyState } from '../../components/EmptyState';
import { FormInput } from '../../components/FormInput';
import { GoldButton } from '../../components/GoldButton';
import { StatusBadge } from '../../components/StatusBadge';
import {
  COLORS,
  RADIUS,
  SPACING,
  formatCurrency,
  formatDuration,
} from '../../theme/theme';
import { formatReadableDate } from '../../utils/schedule';

const STATUS_FILTERS: Array<BookingStatus | 'All'> = [
  'All',
  'Pending',
  'Accepted',
  'In Progress',
  'Completed',
  'Rejected',
];

const ADMIN_EDITABLE_STATUSES: BookingStatus[] = [
  'Pending',
  'Accepted',
  'In Progress',
  'Completed',
  'Rejected',
];

export const AdminBookingsScreen: React.FC = () => {
  const { logout } = useAuth();
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<BookingStatus | 'All'>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [alertPerm, setAlertPerm] = useState(getNotificationPermission());

  // Modal state for updating status & viewing full customer details
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [modalStatus, setModalStatus] = useState<BookingStatus>('Pending');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Real-time Firestore listener — new bookings appear instantly without refreshing
  useEffect(() => {
    const unsub = subscribeAllBookings((list) => {
      setAllBookings(list);
    });
    return () => unsub();
  }, []);

  const bookings = useMemo(() => {
    if (filter === 'All') return allBookings;
    return allBookings.filter((b) => b.status === filter);
  }, [allBookings, filter]);

  const stats: DashboardStats = useMemo(
    () => ({
      totalBookings: allBookings.length,
      pendingBookings: allBookings.filter((b) => b.status === 'Pending').length,
      acceptedBookings: allBookings.filter((b) => b.status === 'Accepted').length,
      inProgressBookings: allBookings.filter((b) => b.status === 'In Progress').length,
      completedBookings: allBookings.filter((b) => b.status === 'Completed').length,
      totalRevenue: allBookings
        .filter((b) => b.status === 'Completed')
        .reduce((sum, b) => sum + b.totalPrice, 0),
      totalCustomers: 0,
      activeServices: 0,
    }),
    [allBookings]
  );

  const loadData = useCallback(async () => {
    const list = await getAllBookings('All');
    setAllBookings(list);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  };

  const handleEnableAlerts = async () => {
    const result = await requestOrderAlertPermission();
    setAlertPerm(result);
    if (result === 'granted') {
      Alert.alert(
        'Order Alerts Enabled',
        'Sound chime and browser notifications are active while the Admin Panel is open.'
      );
    } else if (result === 'denied') {
      Alert.alert(
        'Notifications Blocked',
        'Please allow notifications for this site in your browser settings to get pop-up alerts.'
      );
    } else {
      Alert.alert(
        'Live Alerts Active',
        'In-app banner and sound alerts are enabled whenever a new booking arrives.'
      );
    }
  };

  const handleQuickAction = async (booking: Booking, status: 'Accepted' | 'Rejected') => {
    try {
      await updateBookingStatus(booking.id, status);
      Haptics.notificationAsync(
        status === 'Accepted'
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});
    } catch (err) {
      Alert.alert(
        'Action Failed',
        err instanceof Error ? err.message : 'Unable to update booking.'
      );
    }
  };

  const openManageModal = (booking: Booking) => {
    setSelectedBooking(booking);
    setModalStatus(booking.status);
    setAdminNote(booking.adminNote);
  };

  const handleSaveModal = async () => {
    if (!selectedBooking) return;
    try {
      setSaving(true);
      await updateBookingStatus(selectedBooking.id, modalStatus, adminNote);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSelectedBooking(null);
      await loadData();
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not update booking status.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.eyebrow}>ADMIN PANEL • LIVE</Text>
            <Text style={styles.title}>Bookings</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={handleEnableAlerts}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: RADIUS.md,
                backgroundColor:
                  alertPerm === 'granted' ? COLORS.successBg : COLORS.goldMuted,
                borderWidth: 1,
                borderColor:
                  alertPerm === 'granted'
                    ? 'rgba(52, 199, 89, 0.4)'
                    : COLORS.goldBorderStrong,
              }}
            >
              <Ionicons
                name={
                  alertPerm === 'granted'
                    ? 'notifications'
                    : 'notifications-outline'
                }
                size={15}
                color={alertPerm === 'granted' ? COLORS.success : COLORS.goldLight}
              />
              <Text
                style={{
                  color:
                    alertPerm === 'granted' ? COLORS.success : COLORS.goldLight,
                  fontSize: 11,
                  fontWeight: '800',
                }}
              >
                {alertPerm === 'granted' ? 'Alerts ON' : 'Alerts'}
              </Text>
            </Pressable>
            <View style={styles.revenueBadge}>
              <Text style={styles.revenueLabel}>REV.</Text>
              <Text style={styles.revenueVal}>{formatCurrency(stats.totalRevenue)}</Text>
            </View>
            <Pressable
              onPress={() => {
                if (Platform.OS === 'web' && typeof window !== 'undefined') {
                  if (window.confirm('Sign out of the Admin Panel?')) {
                    logout();
                  }
                } else {
                  Alert.alert('Log Out', 'Sign out of the Admin Panel?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Log Out', style: 'destructive', onPress: logout },
                  ]);
                }
              }}
              style={{
                width: 36,
                height: 36,
                borderRadius: RADIUS.md,
                backgroundColor: COLORS.dangerBg,
                borderWidth: 1,
                borderColor: 'rgba(255, 90, 95, 0.45)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Log Out"
            >
              <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            </Pressable>
          </View>
        </View>

        {/* KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{stats.totalBookings}</Text>
            <Text style={styles.kpiLabel}>Total</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: COLORS.warning }]}>
              {stats.pendingBookings}
            </Text>
            <Text style={styles.kpiLabel}>Pending</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: COLORS.goldLight }]}>
              {stats.acceptedBookings + stats.inProgressBookings}
            </Text>
            <Text style={styles.kpiLabel}>Active</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: COLORS.success }]}>
              {stats.completedBookings}
            </Text>
            <Text style={styles.kpiLabel}>Done</Text>
          </View>
        </View>

        {/* Status Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {STATUS_FILTERS.map((s) => {
            const active = filter === s;
            return (
              <Pressable
                key={s}
                onPress={() => setFilter(s)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={bookings}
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
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.code}>{item.bookingCode}</Text>
                <Text style={styles.customerName}>{item.customerName}</Text>
                <Text style={styles.mobile}>+91 {item.customerMobile}</Text>
              </View>
              <StatusBadge status={item.status} compact />
            </View>

            <View style={styles.metaBlock}>
              <View style={styles.metaLine}>
                <MaterialCommunityIcons name="car" size={14} color={COLORS.gold} />
                <Text style={styles.metaText}>
                  {item.vehicleType}
                  {item.vehicleModel ? ` (${item.vehicleModel})` : ''}
                </Text>
              </View>
              <View style={styles.metaLine}>
                <Ionicons name="calendar-outline" size={14} color={COLORS.gold} />
                <Text style={styles.metaText}>
                  {formatReadableDate(item.scheduledDate)} • {item.scheduledTime}
                </Text>
              </View>
              <View style={styles.metaLine}>
                <Ionicons name="location-outline" size={14} color={COLORS.gold} />
                <Text style={styles.metaText} numberOfLines={2}>
                  {item.address}
                </Text>
              </View>
            </View>

            <View style={styles.servicesStrip}>
              <Text style={styles.servicesText} numberOfLines={2}>
                {item.items.map((i) => i.serviceName).join(' • ')}
              </Text>
              <Text style={styles.price}>{formatCurrency(item.totalPrice)}</Text>
            </View>

            {item.status === 'Pending' ? (
              <View style={styles.actionRow}>
                <GoldButton
                  title="Accept"
                  size="sm"
                  onPress={() => handleQuickAction(item, 'Accepted')}
                  style={{ flex: 1 }}
                  icon={
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={COLORS.textOnGold}
                    />
                  }
                />
                <GoldButton
                  title="Reject"
                  variant="danger"
                  size="sm"
                  onPress={() => handleQuickAction(item, 'Rejected')}
                  style={{ flex: 1 }}
                  icon={<Ionicons name="close-circle" size={16} color={COLORS.danger} />}
                />
                <Pressable
                  onPress={() =>
                    openWhatsApp(item.customerMobile, buildCustomerStatusMessage(item))
                  }
                  style={[
                    styles.manageIconBtn,
                    {
                      backgroundColor: 'rgba(30, 158, 82, 0.16)',
                      borderColor: 'rgba(30, 158, 82, 0.45)',
                    },
                  ]}
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#34C759" />
                </Pressable>
                <Pressable
                  onPress={() => openManageModal(item)}
                  style={styles.manageIconBtn}
                >
                  <Ionicons name="ellipsis-vertical" size={18} color={COLORS.goldLight} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <GoldButton
                  title="Manage / Update Status"
                  variant="secondary"
                  size="sm"
                  onPress={() => openManageModal(item)}
                  style={{ flex: 1 }}
                />
                <Pressable
                  onPress={() =>
                    openWhatsApp(item.customerMobile, buildCustomerStatusMessage(item))
                  }
                  style={[
                    styles.manageIconBtn,
                    {
                      backgroundColor: 'rgba(30, 158, 82, 0.16)',
                      borderColor: 'rgba(30, 158, 82, 0.45)',
                    },
                  ]}
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#34C759" />
                </Pressable>
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="clipboard-outline"
            title="No bookings found"
            subtitle={
              filter === 'All'
                ? 'Customer bookings will appear here in real time once submitted.'
                : `No bookings currently have status "${filter}".`
            }
          />
        }
      />

      {/* Manage Booking Modal */}
      <Modal
        visible={!!selectedBooking}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBooking(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>MANAGE BOOKING</Text>
                <Text style={styles.modalTitle}>
                  {selectedBooking?.bookingCode}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedBooking(null)}
                hitSlop={10}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.text} />
              </Pressable>
            </View>

            {selectedBooking && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalInfoBox}>
                  <Text style={styles.modalCustomer}>
                    {selectedBooking.customerName} • +91 {selectedBooking.customerMobile}
                  </Text>
                  <Text style={styles.modalAddress}>{selectedBooking.address}</Text>
                  <Text style={styles.modalSchedule}>
                    {selectedBooking.vehicleType} •{' '}
                    {formatReadableDate(selectedBooking.scheduledDate)} at{' '}
                    {selectedBooking.scheduledTime} •{' '}
                    {formatDuration(selectedBooking.totalDurationMins)}
                  </Text>
                  <Text style={styles.modalServices}>
                    {selectedBooking.items
                      .map((i) => `${i.serviceName} (${formatCurrency(i.unitPrice)})`)
                      .join('\n')}
                  </Text>
                  <Text style={styles.modalTotal}>
                    Total: {formatCurrency(selectedBooking.totalPrice)}
                  </Text>
                </View>

                <Text style={styles.modalSectionLabel}>Update Status</Text>
                <View style={styles.statusGrid}>
                  {ADMIN_EDITABLE_STATUSES.map((s) => {
                    const active = modalStatus === s;
                    return (
                      <Pressable
                        key={s}
                        onPress={() => setModalStatus(s)}
                        style={[
                          styles.statusChoice,
                          active && styles.statusChoiceActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusChoiceText,
                            active && styles.statusChoiceTextActive,
                          ]}
                        >
                          {s}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={{ marginTop: 14 }}>
                  <FormInput
                    label="Admin Note (Visible to Customer)"
                    icon="chatbox-outline"
                    placeholder="e.g. Specialist Rajesh arriving at 10:25 AM"
                    value={adminNote}
                    onChangeText={setAdminNote}
                    multiline
                  />
                </View>

                <GoldButton
                  title="Save Status Update"
                  onPress={handleSaveModal}
                  loading={saving}
                  style={{ marginTop: 4 }}
                />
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  revenueBadge: {
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'flex-end',
  },
  revenueLabel: {
    color: COLORS.textSecondary,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  revenueVal: {
    color: COLORS.goldLight,
    fontSize: 16,
    fontWeight: '800',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  kpiVal: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  kpiLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  filterScroll: {
    gap: 8,
    marginTop: 12,
    paddingBottom: 2,
  },
  filterPill: {
    paddingHorizontal: 13,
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
    fontSize: 12,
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
    padding: 15,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  code: {
    color: COLORS.goldLight,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  customerName: {
    color: COLORS.text,
    fontSize: 16.5,
    fontWeight: '800',
    marginTop: 2,
  },
  mobile: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    marginTop: 1,
  },
  metaBlock: {
    gap: 5,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    flex: 1,
    lineHeight: 17,
  },
  servicesStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#121210',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginTop: 10,
  },
  servicesText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  price: {
    color: COLORS.goldLight,
    fontSize: 16,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  manageIconBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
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
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalEyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInfoBox: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 16,
    gap: 5,
  },
  modalCustomer: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  modalAddress: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
  },
  modalSchedule: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  modalServices: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalTotal: {
    color: COLORS.goldLight,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  modalSectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 9,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChoice: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  statusChoiceActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  statusChoiceText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  statusChoiceTextActive: {
    color: COLORS.textOnGold,
  },
});
