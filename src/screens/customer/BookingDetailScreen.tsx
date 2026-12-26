import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { Booking, BookingStatus, CustomerStackParamList } from '../../types';
import { cancelBookingByCustomer, getBookingById } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { GoldButton } from '../../components/GoldButton';
import { StatusBadge } from '../../components/StatusBadge';
import {
  COLORS,
  RADIUS,
  SPACING,
  formatCurrency,
  formatDuration,
} from '../../theme/theme';
import { formatReadableDate, formatTimestamp } from '../../utils/schedule';
import {
  OWNER_WHATSAPP_NUMBER,
  buildOwnerBookingMessage,
  openWhatsApp,
} from '../../utils/whatsapp';

type Props = NativeStackScreenProps<CustomerStackParamList, 'BookingDetail'>;

const TRACKING_STEPS: Array<{
  status: BookingStatus;
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    status: 'Pending',
    title: 'Booking Requested',
    desc: 'Saved & awaiting confirmation from Dynamo Detailing.',
    icon: 'time-outline',
  },
  {
    status: 'Accepted',
    title: 'Booking Accepted',
    desc: 'Specialist assigned and scheduled for doorstep visit.',
    icon: 'checkmark-circle-outline',
  },
  {
    status: 'In Progress',
    title: 'Detailing in Progress',
    desc: 'Your vehicle is being cleaned & detailed.',
    icon: 'sparkles-outline',
  },
  {
    status: 'Completed',
    title: 'Completed',
    desc: 'Service finished! Enjoy your showroom shine.',
    icon: 'trophy-outline',
  },
];

export const BookingDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { user } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const loadBooking = useCallback(async () => {
    const data = await getBookingById(route.params.bookingId);
    setBooking(data);
    setLoading(false);
  }, [route.params.bookingId]);

  useFocusEffect(
    useCallback(() => {
      loadBooking();
    }, [loadBooking])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadBooking();
    } finally {
      setRefreshing(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!booking || !user) return;
    try {
      setCancelError(null);
      setCancelling(true);
      const updated = await cancelBookingByCustomer(booking.id, user.id);
      setBooking(updated);
      setConfirmCancel(false);
      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Unable to cancel booking. Please try again.'
      );
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.notFound}>Booking not found.</Text>
        <GoldButton
          title="Go Back"
          onPress={() => navigation.goBack()}
          size="sm"
          style={{ marginTop: 14 }}
        />
      </SafeAreaView>
    );
  }

  const isClosed =
    booking.status === 'Rejected' || booking.status === 'Cancelled';
  const currentStepIndex = TRACKING_STEPS.findIndex(
    (s) => s.status === booking.status
  );

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={21} color={COLORS.text} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.topEyebrow}>BOOKING TRACKER</Text>
          <Text style={styles.topCode}>{booking.bookingCode}</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.gold}
            colors={[COLORS.gold]}
          />
        }
      >
        {/* Status Summary Hero */}
        <View style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View>
              <Text style={styles.heroLabel}>Current Status</Text>
              <Text style={styles.heroUpdated}>
                Updated {formatTimestamp(booking.updatedAt)}
              </Text>
            </View>
            <StatusBadge status={booking.status} />
          </View>

          {booking.adminNote ? (
            <View style={styles.adminNoteBox}>
              <MaterialCommunityIcons
                name="shield-account"
                size={16}
                color={COLORS.gold}
              />
              <Text style={styles.adminNoteText}>
                Team note: {booking.adminNote}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Live Tracking Timeline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tracking Timeline</Text>
          {isClosed ? (
            <View style={styles.closedBox}>
              <Ionicons
                name={
                  booking.status === 'Rejected'
                    ? 'close-circle'
                    : 'ban-outline'
                }
                size={26}
                color={
                  booking.status === 'Rejected' ? COLORS.danger : COLORS.neutral
                }
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.closedTitle}>
                  Booking {booking.status}
                </Text>
                <Text style={styles.closedDesc}>
                  {booking.status === 'Rejected'
                    ? 'This request could not be accepted. Please book another slot.'
                    : 'You cancelled this booking request.'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.timeline}>
              {TRACKING_STEPS.map((step, idx) => {
                const reached = currentStepIndex >= idx;
                const active = currentStepIndex === idx;
                const isLast = idx === TRACKING_STEPS.length - 1;
                return (
                  <View key={step.status} style={styles.timelineRow}>
                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.timelineDot,
                          reached && styles.timelineDotReached,
                          active && styles.timelineDotActive,
                        ]}
                      >
                        <Ionicons
                          name={step.icon}
                          size={14}
                          color={
                            reached ? COLORS.textOnGold : COLORS.textMuted
                          }
                        />
                      </View>
                      {!isLast && (
                        <View
                          style={[
                            styles.timelineLine,
                            currentStepIndex > idx && styles.timelineLineActive,
                          ]}
                        />
                      )}
                    </View>
                    <View style={styles.timelineBody}>
                      <Text
                        style={[
                          styles.timelineTitle,
                          reached && styles.timelineTitleReached,
                        ]}
                      >
                        {step.title}
                      </Text>
                      <Text style={styles.timelineDesc}>{step.desc}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Appointment Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Appointment Details</Text>
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="car" size={18} color={COLORS.gold} />
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>Vehicle</Text>
              <Text style={styles.detailValue}>
                {booking.vehicleType}
                {booking.vehicleModel ? ` • ${booking.vehicleModel}` : ''}
              </Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={18} color={COLORS.gold} />
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>Scheduled Slot</Text>
              <Text style={styles.detailValue}>
                {formatReadableDate(booking.scheduledDate)} at{' '}
                {booking.scheduledTime}
              </Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={18} color={COLORS.gold} />
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>Customer</Text>
              <Text style={styles.detailValue}>
                {booking.customerName} • +91 {booking.customerMobile}
              </Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={18} color={COLORS.gold} />
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>Doorstep Address</Text>
              <Text style={styles.detailValue}>{booking.address}</Text>
            </View>
          </View>
          {booking.notes ? (
            <View style={styles.detailRow}>
              <Ionicons
                name="chatbox-ellipses-outline"
                size={18}
                color={COLORS.gold}
              />
              <View style={styles.detailBody}>
                <Text style={styles.detailLabel}>Instructions</Text>
                <Text style={styles.detailValue}>{booking.notes}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Itemized Services */}
        <View style={styles.card}>
          <View style={styles.itemHeader}>
            <Text style={styles.cardTitle}>Services Breakdown</Text>
            <Text style={styles.durationText}>
              {formatDuration(booking.totalDurationMins)}
            </Text>
          </View>
          {booking.items.map((item) => (
            <View key={item.id} style={styles.lineItem}>
              <Text style={styles.lineName}>{item.serviceName}</Text>
              <Text style={styles.linePrice}>
                {formatCurrency(item.unitPrice)}
              </Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.lineItem}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(booking.totalPrice)}
            </Text>
          </View>
        </View>

        {booking.status === 'Pending' && user?.role === 'customer' && (
          confirmCancel ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmTitle}>
                Cancel booking {booking.bookingCode}?
              </Text>
              <Text style={styles.confirmSub}>
                Your slot will be released immediately.
              </Text>
              {cancelError ? (
                <Text style={styles.cancelErrorText}>{cancelError}</Text>
              ) : null}
              <View style={styles.confirmRow}>
                <Pressable
                  onPress={() => {
                    setConfirmCancel(false);
                    setCancelError(null);
                  }}
                  disabled={cancelling}
                  style={styles.keepBtn}
                >
                  <Text style={styles.keepBtnText}>Keep Booking</Text>
                </Pressable>
                <Pressable
                  onPress={handleCancelConfirm}
                  disabled={cancelling}
                  style={styles.yesCancelBtn}
                >
                  {cancelling ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.yesCancelBtnText}>Yes, Cancel</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <GoldButton
              title="Cancel Booking"
              variant="danger"
              onPress={() => {
                setCancelError(null);
                setConfirmCancel(true);
              }}
              loading={cancelling}
              icon={
                <Ionicons name="close-circle-outline" size={18} color={COLORS.danger} />
              }
              style={{ marginTop: 4 }}
            />
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  notFound: { color: COLORS.textSecondary, fontSize: 16 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topEyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  topCode: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 1,
  },
  scroll: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#19160E',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: 16,
    marginBottom: 14,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroLabel: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  heroUpdated: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  adminNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.18)',
  },
  adminNoteText: {
    color: COLORS.goldLight,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  closedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#131312',
    padding: 14,
    borderRadius: RADIUS.md,
  },
  closedTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  closedDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 18,
  },
  timeline: {
    gap: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    alignItems: 'center',
    width: 28,
  },
  timelineDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#131312',
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotReached: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  timelineDotActive: {
    backgroundColor: COLORS.goldLight,
    borderColor: COLORS.goldBright,
  },
  timelineLine: {
    width: 2,
    height: 28,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  timelineLineActive: {
    backgroundColor: COLORS.gold,
  },
  timelineBody: {
    flex: 1,
    paddingBottom: 14,
  },
  timelineTitle: {
    color: COLORS.textMuted,
    fontSize: 14.5,
    fontWeight: '700',
  },
  timelineTitleReached: {
    color: COLORS.text,
  },
  timelineDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  detailBody: {
    flex: 1,
  },
  detailLabel: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 1,
    lineHeight: 19,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  durationText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  lineName: {
    color: COLORS.textSecondary,
    fontSize: 14,
    flex: 1,
    paddingRight: 10,
  },
  linePrice: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 10,
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  totalValue: {
    color: COLORS.goldLight,
    fontSize: 20,
    fontWeight: '800',
  },
  confirmBox: {
    backgroundColor: '#1E1112',
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 95, 0.45)',
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 6,
  },
  confirmTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmSub: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
  },
  cancelErrorText: {
    color: COLORS.danger,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  keepBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepBtnText: {
    color: COLORS.goldLight,
    fontSize: 13.5,
    fontWeight: '700',
  },
  yesCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: '#C6383D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  yesCancelBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
