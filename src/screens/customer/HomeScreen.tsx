import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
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
import { COLORS, GRADIENTS, RADIUS, SPACING, formatCurrency } from '../../theme/theme';
import { formatReadableDate } from '../../utils/schedule';
import { OWNER_WHATSAPP_NUMBER, openWhatsApp } from '../../utils/whatsapp';

type Props = CompositeScreenProps<
  BottomTabScreenProps<CustomerTabParamList, 'Home'>,
  NativeStackScreenProps<CustomerStackParamList>
>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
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
      Animated.timing(fadeAnim, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 520, useNativeDriver: true }),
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

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.header}>
          <BrandLogo compact />
          {user && user.role === 'customer' ? (
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              style={styles.profileChip}
            >
              <Ionicons name="person-circle" size={20} color={COLORS.gold} />
              <Text style={styles.profileChipText} numberOfLines={1}>
                {user.name.split(' ')[0]}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => navigation.navigate('CustomerAuth', { initialMode: 'login' })}
              style={styles.loginChip}
            >
              <Text style={styles.loginChipText}>Sign In</Text>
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
          {/* Hero Banner */}
          <LinearGradient
            colors={['#241E0F', '#141310', '#0E0E0E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroPill}>
              <MaterialCommunityIcons name="star-four-points" size={12} color={COLORS.goldLight} />
              <Text style={styles.heroPillText}>PREMIUM DOORSTEP SERVICE</Text>
            </View>
            <Text style={styles.heroTitle}>
              Showroom Shine,{'\n'}
              <Text style={styles.heroTitleGold}>Right at Your Door.</Text>
            </Text>
            <Text style={styles.heroDesc}>
              Trained detailing specialists arrive with eco-safe snow foam, microfiber towels, and wax protection.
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
                <Ionicons name="shield-checkmark" size={15} color={COLORS.gold} />
                <Text style={styles.trustText}>Safe Chemicals</Text>
              </View>
              <View style={styles.trustDivider} />
              <View style={styles.trustItem}>
                <Ionicons name="time" size={15} color={COLORS.gold} />
                <Text style={styles.trustText}>On-Time Arrival</Text>
              </View>
              <View style={styles.trustDivider} />
              <View style={styles.trustItem}>
                <Ionicons name="sparkles" size={15} color={COLORS.gold} />
                <Text style={styles.trustText}>Pro Finish</Text>
              </View>
            </View>
          </LinearGradient>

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
                    ACTIVE BOOKING {activeBookingCount > 1 ? `(${activeBookingCount})` : ''}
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
              <Text style={styles.sectionSub}>Prices update live for your car type</Text>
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

          {/* Complete Care Summary Strip */}
          {services.length > 0 && (
            <LinearGradient
              colors={GRADIENTS.goldSoft}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.bundleStrip}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.bundleLabel}>ALL {services.length} SERVICES • {selectedVehicle.toUpperCase()}</Text>
                <Text style={styles.bundlePrice}>{formatCurrency(fullPackageTotal)}</Text>
              </View>
              <GoldButton
                title="Customize"
                variant="secondary"
                size="sm"
                onPress={() =>
                  navigation.navigate('Book', { preselectedVehicle: selectedVehicle })
                }
              />
            </LinearGradient>
          )}

          {/* Services Menu */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Our Services</Text>
              <Text style={styles.sectionSub}>
                Showing pricing for <Text style={styles.goldInline}>{selectedVehicle}</Text>
              </Text>
            </View>
            <Pressable
              onPress={() =>
                navigation.navigate('Book', { preselectedVehicle: selectedVehicle })
              }
            >
              <Text style={styles.seeAll}>Book now</Text>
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
        style={{
          position: 'absolute',
          right: 18,
          bottom: 18,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#1E9E52',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.45,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 5 },
          elevation: 8,
          borderWidth: 1.5,
          borderColor: 'rgba(255,255,255,0.22)',
        }}
        accessibilityLabel="Chat on WhatsApp"
      >
        <Ionicons name="logo-whatsapp" size={30} color="#FFFFFF" />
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
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: '#181816',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  loginChip: {
    paddingHorizontal: 14,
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
    maxWidth: 130,
  },
  profileChipText: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '600',
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 32,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.xl,
    marginBottom: 18,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.goldMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginBottom: 14,
  },
  heroPillText: {
    color: COLORS.goldLight,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  heroTitleGold: {
    color: COLORS.gold,
  },
  heroDesc: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 10,
  },
  heroActions: {
    flexDirection: 'row',
    marginTop: 18,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.16)',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  trustDivider: {
    width: 1,
    height: 14,
    backgroundColor: COLORS.borderLight,
  },
  activeCard: {
    backgroundColor: '#19160E',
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
    letterSpacing: 1.2,
  },
  activeCode: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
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
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sectionSub: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    marginTop: 2,
  },
  goldInline: {
    color: COLORS.goldLight,
    fontWeight: '700',
  },
  seeAll: {
    color: COLORS.goldLight,
    fontSize: 13,
    fontWeight: '700',
  },
  vehicleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  bundleStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 18,
  },
  bundleLabel: {
    color: COLORS.goldLight,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bundlePrice: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  footerAdmin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingVertical: 10,
  },
  footerAdminText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
