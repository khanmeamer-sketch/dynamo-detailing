import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Booking } from '../types';
import { subscribeAllBookings } from '../database/db';
import { COLORS, RADIUS, SPACING, formatCurrency } from '../theme/theme';
import {
  playNewOrderChime,
  triggerBrowserOrderNotification,
} from '../utils/orderAlerts';

export const AdminOrderAlertBar: React.FC = () => {
  const [alertBooking, setAlertBooking] = useState<Booking | null>(null);
  const seenIdsRef = useRef<Set<string> | null>(null);
  const slideAnim = useRef(new Animated.Value(-110)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    Animated.timing(slideAnim, {
      toValue: -110,
      duration: 240,
      useNativeDriver: true,
    }).start(() => setAlertBooking(null));
  };

  const showAlert = (booking: Booking) => {
    setAlertBooking(booking);
    playNewOrderChime(false);
    triggerBrowserOrderNotification(booking);

    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 6,
    }).start();

    hideTimerRef.current = setTimeout(() => {
      dismiss();
    }, 9000);
  };

  useEffect(() => {
    const unsub = subscribeAllBookings((bookings) => {
      const currentIds = new Set(bookings.map((b) => b.id));

      // Initial snapshot: memorize existing IDs so we don't alert on old bookings
      if (seenIdsRef.current === null) {
        seenIdsRef.current = currentIds;
        return;
      }

      const newlyAdded = bookings.filter(
        (b) => !seenIdsRef.current!.has(b.id) && b.status === 'Pending'
      );
      seenIdsRef.current = currentIds;

      if (newlyAdded.length > 0) {
        showAlert(newlyAdded[0]);
      }
    });

    return () => {
      unsub();
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (!alertBooking) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.overlay, { transform: [{ translateY: slideAnim }] }]}
    >
      <View style={styles.toast}>
        <View style={styles.iconCircle}>
          <Ionicons name="notifications" size={20} color={COLORS.textOnGold} />
        </View>
        <View style={styles.body}>
          <Text style={styles.eyebrow}>
            NEW ORDER • {alertBooking.bookingCode}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {alertBooking.customerName} • {alertBooking.vehicleType} •{' '}
            {formatCurrency(alertBooking.totalPrice)}
          </Text>
          <Text style={styles.sub} numberOfLines={1}>
            {alertBooking.scheduledDate} at {alertBooking.scheduledTime}
          </Text>
        </View>
        <Pressable onPress={dismiss} hitSlop={10} style={styles.closeBtn}>
          <Ionicons name="close" size={18} color={COLORS.textSecondary} />
        </Pressable>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 12,
    left: SPACING.md,
    right: SPACING.md,
    zIndex: 999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1B160B',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.goldLight,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
  },
  sub: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    marginTop: 1,
  },
  closeBtn: {
    padding: 4,
  },
});
