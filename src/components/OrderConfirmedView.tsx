import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Booking } from '../types';
import { GoldButton } from './GoldButton';
import {
  COLORS,
  GRADIENTS,
  RADIUS,
  SPACING,
  formatCurrency,
} from '../theme/theme';
import { formatReadableDate } from '../utils/schedule';
import { playNewOrderChime } from '../utils/orderAlerts';
import {
  OWNER_WHATSAPP_DISPLAY,
  OWNER_WHATSAPP_NUMBER,
  buildOwnerBookingMessage,
  openWhatsApp,
} from '../utils/whatsapp';

interface OrderConfirmedViewProps {
  booking: Booking;
  onTrack: () => void;
  onBookAnother: () => void;
}

const BURST_PARTICLES = [
  { angle: -90, dist: 76, size: 10, color: '#F8E39A' },
  { angle: -50, dist: 84, size: 8, color: '#D4AF37' },
  { angle: -15, dist: 78, size: 9, color: '#FFFFFF' },
  { angle: 25, dist: 86, size: 8, color: '#F3D77A' },
  { angle: 60, dist: 74, size: 10, color: '#D4AF37' },
  { angle: 120, dist: 74, size: 9, color: '#F8E39A' },
  { angle: 155, dist: 86, size: 8, color: '#FFFFFF' },
  { angle: 195, dist: 78, size: 10, color: '#D4AF37' },
  { angle: 230, dist: 84, size: 8, color: '#F3D77A' },
  { angle: 270, dist: 62, size: 7, color: '#34C759' },
];

export const OrderConfirmedView: React.FC<OrderConfirmedViewProps> = ({
  booking,
  onTrack,
  onBookAnother,
}) => {
  const badgeScale = useRef(new Animated.Value(0)).current;
  const checkRotate = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const burstProgress = useRef(new Animated.Value(0)).current;
  const textFade = useRef(new Animated.Value(0)).current;
  const textSlide = useRef(new Animated.Value(20)).current;
  const cardFade = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(28)).current;
  const waPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    playNewOrderChime(false);

    // 1. Pop in gold checkmark badge + burst particles
    Animated.sequence([
      Animated.parallel([
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }),
        Animated.timing(checkRotate, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.back(1.6)),
          useNativeDriver: true,
        }),
        Animated.timing(burstProgress, {
          toValue: 1,
          duration: 850,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // 2. Staggered text & receipt slide up
    Animated.stagger(130, [
      Animated.parallel([
        Animated.timing(textFade, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(textSlide, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(cardFade, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(cardSlide, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // 3. Expanding luxury pulse rings
    const makeRingLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

    const loop1 = makeRingLoop(ring1, 0);
    const loop2 = makeRingLoop(ring2, 900);
    const waLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(waPulse, {
          toValue: 1.03,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(waPulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    loop1.start();
    loop2.start();
    waLoop.start();

    return () => {
      loop1.stop();
      loop2.stop();
      waLoop.stop();
    };
  }, [
    badgeScale,
    burstProgress,
    cardFade,
    cardSlide,
    checkRotate,
    ring1,
    ring2,
    textFade,
    textSlide,
    waPulse,
  ]);

  const spin = checkRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-25deg', '0deg'],
  });

  const ringStyle = (val: Animated.Value) => ({
    opacity: val.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.55, 0] }),
    transform: [
      {
        scale: val.interpolate({ inputRange: [0, 1], outputRange: [1, 2.05] }),
      },
    ],
  });

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Animated Emblem + Pulse Rings + Confetti Sparkles */}
        <View style={styles.heroWrap}>
          <Animated.View style={[styles.pulseRing, ringStyle(ring1)]} />
          <Animated.View style={[styles.pulseRing, ringStyle(ring2)]} />

          {BURST_PARTICLES.map((p, idx) => {
            const rad = (p.angle * Math.PI) / 180;
            const translateX = burstProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, Math.cos(rad) * p.dist],
            });
            const translateY = burstProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, Math.sin(rad) * p.dist],
            });
            const opacity = burstProgress.interpolate({
              inputRange: [0, 0.25, 0.8, 1],
              outputRange: [0, 1, 0.9, 0],
            });
            const scale = burstProgress.interpolate({
              inputRange: [0, 0.4, 1],
              outputRange: [0.3, 1.25, 0.4],
            });

            return (
              <Animated.View
                key={idx}
                style={[
                  styles.particle,
                  {
                    width: p.size,
                    height: p.size,
                    borderRadius: p.size / 2,
                    backgroundColor: p.color,
                    opacity,
                    transform: [{ translateX }, { translateY }, { scale }],
                  },
                ]}
              />
            );
          })}

          <Animated.View
            style={{
              transform: [{ scale: badgeScale }, { rotate: spin }],
            }}
          >
            <LinearGradient
              colors={GRADIENTS.gold}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.successCircle}
            >
              <Ionicons name="checkmark" size={50} color={COLORS.textOnGold} />
            </LinearGradient>
          </Animated.View>
        </View>

        {/* Animated Heading */}
        <Animated.View
          style={{
            alignItems: 'center',
            opacity: textFade,
            transform: [{ translateY: textSlide }],
          }}
        >
          <View style={styles.cloudPill}>
            <Ionicons name="cloud-done" size={14} color={COLORS.goldLight} />
            <Text style={styles.eyebrow}>SYNCED LIVE TO CLOUD</Text>
          </View>
          <Text style={styles.title}>Booking Confirmed!</Text>
          <Text style={styles.subtitle}>
            Your doorstep detailing booking is saved and ready. Send it on WhatsApp for instant response.
          </Text>
        </Animated.View>

        {/* Animated Receipt & Action Buttons */}
        <Animated.View
          style={{
            width: '100%',
            opacity: cardFade,
            transform: [{ translateY: cardSlide }],
          }}
        >
          <View style={styles.receiptCard}>
            <View style={styles.receiptRow}>
              <View style={styles.labelWithIcon}>
                <Ionicons name="receipt-outline" size={15} color={COLORS.gold} />
                <Text style={styles.receiptLabel}>Booking ID</Text>
              </View>
              <Text style={styles.receiptCode}>{booking.bookingCode}</Text>
            </View>
            <View style={styles.receiptRow}>
              <View style={styles.labelWithIcon}>
                <Ionicons name="pulse-outline" size={15} color={COLORS.warning} />
                <Text style={styles.receiptLabel}>Status</Text>
              </View>
              <Text style={[styles.receiptValue, { color: COLORS.warning }]}>
                {booking.status}
              </Text>
            </View>
            <View style={styles.receiptRow}>
              <View style={styles.labelWithIcon}>
                <MaterialCommunityIcons name="car" size={16} color={COLORS.gold} />
                <Text style={styles.receiptLabel}>Vehicle</Text>
              </View>
              <Text style={styles.receiptValue}>
                {booking.vehicleType}
                {booking.vehicleModel ? ` (${booking.vehicleModel})` : ''}
              </Text>
            </View>
            <View style={styles.receiptRow}>
              <View style={styles.labelWithIcon}>
                <Ionicons name="calendar-outline" size={15} color={COLORS.gold} />
                <Text style={styles.receiptLabel}>Schedule</Text>
              </View>
              <Text style={styles.receiptValue}>
                {formatReadableDate(booking.scheduledDate)} • {booking.scheduledTime}
              </Text>
            </View>
            <View style={styles.receiptRow}>
              <View style={styles.labelWithIcon}>
                <MaterialCommunityIcons name="car-wash" size={16} color={COLORS.gold} />
                <Text style={styles.receiptLabel}>Services</Text>
              </View>
              <Text style={styles.receiptValue}>{booking.items.length} selected</Text>
            </View>
            <View style={[styles.receiptRow, styles.receiptTotalRow]}>
              <Text style={styles.receiptTotalLabel}>Total Amount</Text>
              <Text style={styles.receiptTotalValue}>
                {formatCurrency(booking.totalPrice)}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() =>
              openWhatsApp(OWNER_WHATSAPP_NUMBER, buildOwnerBookingMessage(booking))
            }
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              marginTop: 18,
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: RADIUS.pill,
              backgroundColor: 'rgba(30, 158, 82, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(30, 158, 82, 0.35)',
              alignSelf: 'center',
            }}
          >
            <Ionicons name="logo-whatsapp" size={16} color="#34C759" />
            <Text style={{ color: '#9BE5B4', fontSize: 12, fontWeight: '600' }}>
              WhatsApp message ready ({OWNER_WHATSAPP_DISPLAY}) — tap if not opened
            </Text>
          </Pressable>

          <GoldButton
            title="Track Booking Status"
            onPress={onTrack}
            icon={
              <Ionicons name="navigate-outline" size={18} color={COLORS.textOnGold} />
            }
            style={{ width: '100%', marginTop: 14 }}
          />
          <GoldButton
            title="Book Another Wash"
            variant="secondary"
            onPress={onBookAnother}
            icon={
              <MaterialCommunityIcons
                name="car-wash"
                size={18}
                color={COLORS.goldLight}
              />
            }
            style={{ width: '100%', marginTop: 10 }}
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    paddingTop: 32,
    paddingBottom: 36,
  },
  heroWrap: {
    width: 180,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pulseRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    borderColor: COLORS.gold,
  },
  particle: {
    position: 'absolute',
  },
  successCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.gold,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  cloudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginBottom: 10,
  },
  eyebrow: {
    color: COLORS.goldLight,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.lg,
    gap: 11,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  receiptLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  receiptCode: {
    color: COLORS.goldLight,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  receiptValue: {
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },
  receiptTotalRow: {
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  receiptTotalLabel: {
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  receiptTotalValue: {
    color: COLORS.goldLight,
    fontSize: 21,
    fontWeight: '800',
  },
  waButton: {
    width: '100%',
    backgroundColor: '#1E9E52',
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  waButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  waHint: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 7,
  },
});
