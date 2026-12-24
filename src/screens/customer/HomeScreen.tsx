import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  ImageBackground,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CustomerStackParamList,
  CustomerTabParamList,
  Service,
  VEHICLE_TYPES,
  VehicleType,
  getServicePrice,
} from '../../types';
import { getCustomerBookings, getServices } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/BrandLogo';
import { GoldButton } from '../../components/GoldButton';
import { ServiceCard } from '../../components/ServiceCard';
import { StatusBadge } from '../../components/StatusBadge';
import { VehicleCard } from '../../components/VehicleCard';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING, formatCurrency } from '../../theme/theme';
import { formatReadableDate } from '../../utils/schedule';
import { OWNER_WHATSAPP_NUMBER, openWhatsApp } from '../../utils/whatsapp';

const HERO_CAR_IMAGE = require('../../../assets/hero-car.jpg');

type Props = CompositeScreenProps<
  BottomTabScreenProps<CustomerTabParamList, 'Home'>,
  NativeStackScreenProps<CustomerStackParamList>
>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('Sedan');
  const [services, setServices] = useState<Service[]>([]);
  const [activeBookingCount, setActiveBookingCount] = useState(0);
  const [latestActive, setLatestActive] = useState<{
    id: string;
    bookingCode: string;
    vehicleType: VehicleType;
    scheduledDate: string;
    scheduledTime: string;
    status: 'Pending' | 'Accepted' | 'In Progress' | 'Completed' | 'Rejected' | 'Cancelled';
    totalPrice: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 540, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 540, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const loadData = useCallback(async () => {
    const list = await getServices(false);
    setServices(list);

    if (user && user.role === 'customer') {
      const bookings = await getCustomerBookings(user.id);
      const active = bookings.filter(
        (b) => b.status === 'Pending' || b.status === 'Accepted' || b.status === 'In Progress'
      );
      setActiveBookingCount(active.length);
      setLatestActive(active[0] ?? null);
    } else {
      setActiveBookingCount(0);
      setLatestActive(null);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  };

  const fullPackageTotal = services.reduce(
    (sum, svc) => sum + getServicePrice(svc, selectedVehicle),
    0
  );

  const startingFor = (v: VehicleType) => {
    if (services.length === 0) return undefined;
    return Math.min(...services.map((s) => getServicePrice(s, v)));
  };

  const lowestStarting = startingFor(selectedVehicle);

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.header}>
          <BrandLogo compact />
          {user && user.role === 'customer' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Pressable
                onPress={() => navigation.navigate('Profile')}
                style={styles.profileChip}
              >
                <Ionicons name="person-circle" size={19} color={COLORS.gold} />
                <Text style={styles.profileChipText} numberOfLines={1}>
                  {user.name.split(' ')[0]}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (Platform.OS === 'web' && typeof window !== 'undefined') {
                    if (window.confirm('Sign out of your account?')) {
                      logout();
                    }
                  } else {
                    Alert.alert('Log Out', 'Are you sure you want to log out?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Log Out', style: 'destructive', onPress: logout },
                    ]);
                  }
                }}
                style={[
                  styles.loginChip,
                  {
                    backgroundColor: COLORS.dangerBg,
                    borderColor: 'rgba(255, 90, 95, 0.45)',
                    paddingHorizontal: 9,
                  },
                ]}
                accessibilityLabel="Log Out"
              >
                <Ionicons name="log-out-outline" size={16} color={COLORS.danger} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => navigation.navigate('CustomerAuth', { initialMode: 'register' })}
              style={styles.loginChip}
            >
              <Ionicons name="person-add-outline" size={13} color={COLORS.goldLight} />
              <Text style={styles.loginChipText}>Sign In / Sign Up</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>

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
        <Animated.View
          style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
        >
          {/* Full-Bleed Luxury Studio Hero Card */}
          <View style={styles.heroFrame}>
            <ImageBackground
              source={HERO_CAR_IMAGE}
              resizeMode="cover"
              style={styles.heroBg}
              imageStyle={styles.heroBgImage}
            >
              <LinearGradient
                colors={[
                  'rgba(7,7,7,0.35)',
                  'rgba(7,7,7,0.62)',
                  'rgba(7,7,7,0.96)',
                ]}
                locations={[0, 0.48, 1]}
                style={styles.heroOverlay}
              >
                <View style={styles.heroTopRow}>
                  <View style={styles.heroPill}>
                    <Ionicons name="sparkles" size={12} color={COLORS.goldBright} />
                    <Text style={styles.heroPillText}>PREMIUM DOORSTEP STUDIO</Text>
                  </View>
                  {lowestStarting !== undefined && (
                    <View style={styles.priceBadge}>
                      <Text style={styles.priceBadgeText}>
                        From {formatCurrency(lowestStarting)}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.heroContentBottom}>
                  <Text style={styles.heroTitle}>
                    Showroom Shine,{'\n'}
                    <Text style={styles.heroTitleGold}>Right at Your Door.</Text>
                  </Text>
                  <Text style={styles.heroDesc}>
                    Hand-finished foam wash, deep cabin detailing & carnauba wax delivered directly to your parking spot.
                  </Text>

                  <View style={styles.heroActions}>
                    <GoldButton
                      title="Book Doorstep Wash"
                      onPress={() =>
                        navigation.navigate('Book', { preselectedVehicle: selectedVehicle })
                      }
                      icon={
                        <MaterialCommunityIcons
                          name="calendar-check"
                          size={18}
                          color={COLORS.textOnGold}
                        />
                      }
                      style={{ flex: 1 }}
                    />
                  </View>

                  <View style={styles.trustRow}>
                    <View style={styles.trustItem}>
                      <Ionicons name="shield-checkmark" size={14} color={COLORS.goldLight} />
                      <Text style={styles.trustText}>pH-Safe Foam</Text>
                    </View>
                    <View style={styles.trustDivider} />
                    <View style={styles.trustItem}>
                      <Ionicons name="time" size={14} color={COLORS.goldLight} />
                      <Text style={styles.trustText}>On-Time Arrival</Text>
                    </View>
                    <View style={styles.trustDivider} />
                    <View style={styles.trustItem}>
                      <MaterialCommunityIcons name="shimmer" size={15} color={COLORS.goldLight} />
                      <Text style={styles.trustText}>Gloss Finish</Text>
                    </View>
                  </View>
                </View>
              </LinearGradient>
            </ImageBackground>
          </View>

          {/* Active Booking Tracker Card */}
          {latestActive && (
            <Pressable
              onPress={() =>
                navigation.navigate('BookingDetail', { bookingId: latestActive.id })
              }
              style={styles.activeCard}
            >
              <View style={styles.activeTop}>
                <View>
                  <Text style={styles.activeEyebrow}>
                    LIVE BOOKING {activeBookingCount > 1 ? `(${activeBookingCount})` : ''}
                  </Text>
                  <Text style={styles.activeCode}>{latestActive.bookingCode}</Text>
                </View>
                <StatusBadge status={latestActive.status} compact />
              </View>
              <View style={styles.activeMeta}>
                <Text style={styles.activeMetaText}>
                  {latestActive.vehicleType} • {formatReadableDate(latestActive.scheduledDate)} •{' '}
                  {latestActive.scheduledTime}
                </Text>
                <View style={styles.trackLink}>
                  <Text style={styles.trackLinkText}>Track</Text>
                  <Ionicons name="chevron-forward" size={14} color={COLORS.goldLight} />
                </View>
              </View>
            </Pressable>
          )}

          {/* Vehicle Type Quick Selector */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Select Your Vehicle</Text>
              <Text style={styles.sectionSub}>Prices update live for your car category</Text>
            </View>
          </View>
          <View style={styles.vehicleRow}>
            {VEHICLE_TYPES.map((type) => (
              <VehicleCard
                key={type}
                type={type}
                selected={selectedVehicle === type}
                onSelect={setSelectedVehicle}
                layout="grid"
                startingPrice={startingFor(type)}
              />
            ))}
          </View>

          {/* VIP Black-Card Complete Care Package Banner */}
          {services.length > 0 && (
            <LinearGradient
              colors={['#231C0D', '#15120B', '#12100C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.vipCard}
            >
              <View style={styles.vipTopRow}>
                <View style={styles.vipBadge}>
                  <MaterialCommunityIcons name="crown" size={13} color={COLORS.textOnGold} />
                  <Text style={styles.vipBadgeText}>SIGNATURE PACKAGE</Text>
                </View>
                <Text style={styles.vipCount}>{services.length} Services</Text>
              </View>
              <View style={styles.vipBottomRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.vipSub}>Complete Care • {selectedVehicle}</Text>
                  <Text style={styles.vipPrice}>{formatCurrency(fullPackageTotal)}</Text>
                </View>
                <GoldButton
                  title="Customize"
                  variant="secondary"
                  size="sm"
                  onPress={() =>
                    navigation.navigate('Book', { preselectedVehicle: selectedVehicle })
                  }
                />
              </View>
            </LinearGradient>
          )}

          {/* Services Menu */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Detailing Menu</Text>
              <Text style={styles.sectionSub}>
                Live pricing for <Text style={styles.goldInline}>{selectedVehicle}</Text>
              </Text>
            </View>
            <Pressable
              onPress={() =>
                navigation.navigate('Book', { preselectedVehicle: selectedVehicle })
              }
              style={styles.seeAllPill}
            >
              <Text style={styles.seeAll}>Book now</Text>
              <Ionicons name="arrow-forward" size={13} color={COLORS.goldLight} />
            </Pressable>
          </View>

          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              vehicleType={selectedVehicle}
              onPress={() =>
                navigation.navigate('Book', {
                  preselectedVehicle: selectedVehicle,
                  preselectedServiceId: service.id,
                })
              }
            />
          ))}

          {/* Luxury 3-Step Experience Strip */}
          <View style={styles.stepsCard}>
            <Text style={styles.stepsEyebrow}>THE DYNAMO EXPERIENCE</Text>
            <View style={styles.stepsRow}>
              <View style={styles.stepCol}>
                <View style={styles.stepIconWrap}>
                  <Ionicons name="car-sport-outline" size={18} color={COLORS.goldLight} />
                </View>
                <Text style={styles.stepTitle}>1. Select</Text>
                <Text style={styles.stepDesc}>Pick car & slot</Text>
              </View>
              <View style={styles.stepConnector} />
              <View style={styles.stepCol}>
                <View style={styles.stepIconWrap}>
                  <MaterialCommunityIcons name="car-wash" size={19} color={COLORS.goldLight} />
                </View>
                <Text style={styles.stepTitle}>2. We Detail</Text>
                <Text style={styles.stepDesc}>At your doorstep</Text>
              </View>
              <View style={styles.stepConnector} />
              <View style={styles.stepCol}>
                <View style={styles.stepIconWrap}>
                  <Ionicons name="sparkles-outline" size={18} color={COLORS.goldLight} />
                </View>
                <Text style={styles.stepTitle}>3. Shine</Text>
                <Text style={styles.stepDesc}>Showroom finish</Text>
              </View>
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Floating WhatsApp Quick Chat Button */}
      <Pressable
        onPress={() =>
          openWhatsApp(
            OWNER_WHATSAPP_NUMBER,
            'Hello DYNAMO DETAILING! I want to book a doorstep car wash.'
          )
        }
        style={styles.waFab}
        accessibilityLabel="Chat on WhatsApp"
      >
        <Ionicons name="logo-whatsapp" size={28} color="#FFFFFF" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  safeTop: {
    backgroundColor: 'rgba(7, 7, 7, 0.96)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.14)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 11,
  },
  loginChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    backgroundColor: COLORS.goldMuted,
  },
  loginChipText: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '700',
  },
  profileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    maxWidth: 135,
  },
  profileChipText: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '600',
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 92,
  },
  heroFrame: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: '#090908',
    shadowColor: COLORS.gold,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  heroBg: {
    width: '100%',
    minHeight: 330,
  },
  heroBgImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: SPACING.lg,
    paddingTop: 16,
    paddingBottom: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(10, 9, 7, 0.72)',
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  heroPillText: {
    color: COLORS.goldBright,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  priceBadge: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  priceBadgeText: {
    color: COLORS.goldLight,
    fontSize: 11,
    fontWeight: '800',
  },
  heroContentBottom: {
    marginTop: 72,
  },
  heroTitle: {
    fontFamily: FONTS.display,
    color: COLORS.text,
    fontSize: 27,
    lineHeight: 35,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  heroTitleGold: {
    color: COLORS.goldLight,
  },
  heroDesc: {
    fontFamily: FONTS.body,
    color: '#CFCAC0',
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 9,
  },
  heroActions: {
    flexDirection: 'row',
    marginTop: 16,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.2)',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    fontFamily: FONTS.body,
    color: '#DDD7C8',
    fontSize: 10.5,
    fontWeight: '600',
  },
  trustDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(212, 175, 55, 0.28)',
  },
  activeCard: {
    backgroundColor: '#18140C',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: 15,
    marginBottom: 18,
  },
  activeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeEyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  activeCode: {
    fontFamily: FONTS.display,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  activeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.14)',
  },
  activeMetaText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flex: 1,
    paddingRight: 8,
  },
  trackLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  trackLinkText: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 13,
  },
  sectionTitle: {
    fontFamily: FONTS.display,
    color: COLORS.text,
    fontSize: 18.5,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  sectionSub: {
    fontFamily: FONTS.body,
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginTop: 2,
  },
  goldInline: {
    color: COLORS.goldLight,
    fontWeight: '700',
  },
  seeAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  seeAll: {
    color: COLORS.goldLight,
    fontSize: 12,
    fontWeight: '700',
  },
  vehicleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  vipCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: 16,
    marginBottom: 18,
  },
  vipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.gold,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  vipBadgeText: {
    color: COLORS.textOnGold,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  vipCount: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  vipBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  vipSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  vipPrice: {
    color: COLORS.goldBright,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 1,
  },
  stepsCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: 16,
    marginTop: 12,
  },
  stepsEyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
    textAlign: 'center',
    marginBottom: 14,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepCol: {
    flex: 1,
    alignItems: 'center',
  },
  stepIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  stepTitle: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  stepDesc: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    marginTop: 2,
    textAlign: 'center',
  },
  stepConnector: {
    width: 16,
    height: 1,
    backgroundColor: COLORS.goldBorder,
    marginBottom: 24,
  },
  waFab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1E9E52',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E9E52',
    shadowOpacity: 0.48,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
  },
});
