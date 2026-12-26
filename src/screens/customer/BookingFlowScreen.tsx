import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import {
  Booking,
  CustomerStackParamList,
  CustomerTabParamList,
  Service,
  VEHICLE_TYPES,
  VehicleType,
  getServicePrice,
} from '../../types';
import { createBooking, getServices } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { FormInput } from '../../components/FormInput';
import { GoldButton } from '../../components/GoldButton';
import { ServiceCard } from '../../components/ServiceCard';
import { VehicleCard } from '../../components/VehicleCard';
import { OrderConfirmedView } from '../../components/OrderConfirmedView';
import { LocationMapPicker, PickedLocation } from '../../components/LocationMapPicker';
import {
  COLORS,
  RADIUS,
  SPACING,
  formatCurrency,
  formatDuration,
} from '../../theme/theme';
import {
  TIME_SLOTS,
  formatReadableDate,
  getUpcomingDates,
  isSlotAvailable,
} from '../../utils/schedule';
import {
  validateAddress,
  validateMobile,
  validateName,
} from '../../utils/validation';
import {
  OWNER_WHATSAPP_DISPLAY,
  OWNER_WHATSAPP_NUMBER,
  buildOwnerBookingMessage,
  openWhatsApp,
} from '../../utils/whatsapp';
import {
  ADVANCE_AMOUNT,
  OWNER_UPI_ID,
  PaymentMode,
  notifyOwnerSilent,
  openUpiApp,
} from '../../utils/payment';

type Props = CompositeScreenProps<
  BottomTabScreenProps<CustomerTabParamList, 'Book'>,
  NativeStackScreenProps<CustomerStackParamList>
>;

const STEP_LABELS = ['Vehicle', 'Services', 'Details', 'Confirm'];

export const BookingFlowScreen: React.FC<Props> = ({ navigation, route }) => {
  const { user, refreshSession } = useAuth();
  const [step, setStep] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    route.params?.preselectedVehicle ?? 'Sedan'
  );
  const [vehicleModel, setVehicleModel] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    route.params?.preselectedServiceId ? [route.params.preselectedServiceId] : []
  );

  // Customer Details & Schedule
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerMobile, setCustomerMobile] = useState(user?.mobile ?? '');
  const [address, setAddress] = useState(user?.defaultAddress ?? '');
  const [pickedLocation, setPickedLocation] = useState<PickedLocation | null>(null);
  const [notes, setNotes] = useState('');

  const dateOptions = useMemo(() => getUpcomingDates(14), []);
  const [selectedDate, setSelectedDate] = useState(dateOptions[0]?.isoDate ?? '');
  const [selectedTime, setSelectedTime] = useState('');

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('advance');
  const [utrRef, setUtrRef] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      getServices(false).then((list) => {
        setServices(list);
        // Drop any deactivated service IDs from selection
        setSelectedIds((prev) =>
          prev.filter((id) => list.some((s) => s.id === id))
        );
      });
    }, [])
  );

  // Sync params when navigating from HomeScreen
  useEffect(() => {
    if (route.params?.preselectedVehicle) {
      setVehicleType(route.params.preselectedVehicle);
    }
    if (route.params?.preselectedServiceId) {
      const id = route.params.preselectedServiceId;
      setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  }, [route.params?.preselectedVehicle, route.params?.preselectedServiceId]);

  // Autofill customer details when user logs in
  useEffect(() => {
    if (user && user.role === 'customer') {
      setCustomerName((prev) => prev || user.name);
      setCustomerMobile((prev) => prev || user.mobile);
      setAddress((prev) => prev || user.defaultAddress);
    }
  }, [user]);

  // Keep selectedTime valid when date changes
  useEffect(() => {
    const valid = TIME_SLOTS.filter((slot) => isSlotAvailable(selectedDate, slot));
    if (!valid.some((s) => s.label === selectedTime)) {
      setSelectedTime(valid[0]?.label ?? '');
    }
  }, [selectedDate, selectedTime]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedIds.includes(s.id)),
    [services, selectedIds]
  );

  const totalPrice = useMemo(
    () =>
      selectedServices.reduce((sum, s) => sum + getServicePrice(s, vehicleType), 0),
    [selectedServices, vehicleType]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMins, 0),
    [selectedServices]
  );

  const toggleService = (id: string) => {
    setActionError(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllServices = () => {
    if (selectedIds.length === services.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(services.map((s) => s.id));
    }
  };

  const validateDetailsStep = (): boolean => {
    const nextErrors: Record<string, string | null> = {
      customerName: validateName(customerName),
      customerMobile: validateMobile(customerMobile),
      address: validateAddress(address),
      selectedTime: selectedTime ? null : 'Please select an available time slot.',
    };
    setErrors(nextErrors);
    return !Object.values(nextErrors).some(Boolean);
  };

  const handleNext = () => {
    setActionError(null);
    if (step === 1 && selectedIds.length === 0) {
      setActionError('Please choose at least one car detailing service to continue.');
      return;
    }
    if (step === 2 && !validateDetailsStep()) {
      setActionError('Please fill your name, mobile number, address, and time slot.');
      return;
    }
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const handleConfirmBooking = async () => {
    setActionError(null);
    if (!user || user.role !== 'customer') {
      navigation.navigate('CustomerAuth', {
        initialMode: 'login',
        redirectTo: 'Book',
      });
      return;
    }

    if (selectedIds.length === 0) {
      setStep(1);
      return;
    }
    if (!validateDetailsStep()) {
      setStep(2);
      return;
    }

    const advanceDueNow = Math.min(ADVANCE_AMOUNT, totalPrice);
    const balanceDueAfter = Math.max(0, totalPrice - advanceDueNow);
    const cleanUtr = utrRef.trim();

    if (paymentMode === 'advance' && cleanUtr.length < 6) {
      const msg = `Pay ${formatCurrency(advanceDueNow)} via UPI (${OWNER_UPI_ID}) and enter the Transaction / UTR ID above, or select "Pay Full After Service".`;
      setPaymentError(msg);
      setActionError(msg);
      return;
    }
    setPaymentError(null);

    const paymentLine =
      paymentMode === 'advance'
        ? `Payment: ${formatCurrency(advanceDueNow)} Advance (UPI ${OWNER_UPI_ID}) | UTR: ${cleanUtr} | Balance Due: ${formatCurrency(balanceDueAfter)}`
        : `Payment: Pay After Service (${formatCurrency(totalPrice)})`;

    const noteParts = [paymentLine];
    if (pickedLocation) noteParts.push(`Map: ${pickedLocation.mapsUrl}`);
    if (notes.trim()) noteParts.push(notes.trim());
    const finalNotes = noteParts.join('\n').slice(0, 400);

    try {
      setSubmitting(true);
      const saved = await createBooking({
        customerId: user.id,
        customerName,
        customerMobile,
        address,
        vehicleType,
        vehicleModel,
        scheduledDate: selectedDate,
        scheduledTime: selectedTime,
        serviceIds: selectedIds,
        notes: finalNotes,
      });
      await refreshSession();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setConfirmedBooking(saved);

      // Try silent server-side WhatsApp alert first (CallMeBot); fall back to wa.me only if not configured yet
      const ownerMsg = buildOwnerBookingMessage(saved);
      const sentSilently = await notifyOwnerSilent(ownerMsg);
      if (!sentSilently) {
        openWhatsApp(OWNER_WHATSAPP_NUMBER, ownerMsg);
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not save your booking to the database. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetWizard = () => {
    setConfirmedBooking(null);
    setStep(0);
    setSelectedIds([]);
    setVehicleModel('');
    setPickedLocation(null);
    setNotes('');
    setPaymentMode('advance');
    setUtrRef('');
    setPaymentError(null);
    setActionError(null);
    setErrors({});
  };

  // Real confirmation view — ONLY shown after Firestore save commits
  if (confirmedBooking) {
    return (
      <OrderConfirmedView
        booking={confirmedBooking}
        onTrack={() => {
          const id = confirmedBooking.id;
          resetWizard();
          navigation.navigate('BookingDetail', { bookingId: id });
        }}
        onBookAnother={resetWizard}
      />
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          {step > 0 ? (
            <Pressable
              onPress={() => setStep((prev) => prev - 1)}
              style={styles.backBtn}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.text} />
            </Pressable>
          ) : (
            <View style={{ width: 36 }} />
          )}
          <Text style={styles.headerTitle}>Book Doorstep Wash</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Progress Stepper */}
        <View style={styles.stepper}>
          {STEP_LABELS.map((label, idx) => {
            const done = idx < step;
            const active = idx === step;
            return (
              <Pressable
                key={label}
                onPress={() => {
                  if (idx <= step) setStep(idx);
                }}
                style={styles.stepItem}
              >
                <View
                  style={[
                    styles.stepDot,
                    done && styles.stepDotDone,
                    active && styles.stepDotActive,
                  ]}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={12} color={COLORS.textOnGold} />
                  ) : (
                    <Text
                      style={[
                        styles.stepNum,
                        active && styles.stepNumActive,
                      ]}
                    >
                      {idx + 1}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    (active || done) && styles.stepLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* STEP 1: VEHICLE SELECTION */}
          {step === 0 && (
            <View>
              <Text style={styles.stepHeading}>Choose Your Vehicle Type</Text>
              <Text style={styles.stepSub}>
                Pricing is tailored to your vehicle size for accurate doorstep detailing.
              </Text>
              {VEHICLE_TYPES.map((type) => (
                <VehicleCard
                  key={type}
                  type={type}
                  selected={vehicleType === type}
                  onSelect={setVehicleType}
                />
              ))}
              <View style={{ marginTop: 8 }}>
                <FormInput
                  label="Car Model / Color (Optional)"
                  icon="car-sport-outline"
                  placeholder="e.g. Hyundai Creta • Black"
                  value={vehicleModel}
                  onChangeText={setVehicleModel}
                  helperText="Helps our detailing specialist spot your vehicle easily."
                />
              </View>
            </View>
          )}

          {/* STEP 2: SERVICE SELECTION */}
          {step === 1 && (
            <View>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepHeading}>Select Services</Text>
                  <Text style={styles.stepSub}>
                    Prices shown for{' '}
                    <Text style={styles.goldText}>{vehicleType}</Text>
                  </Text>
                </View>
                <Pressable onPress={selectAllServices} style={styles.selectAllBtn}>
                  <Text style={styles.selectAllText}>
                    {selectedIds.length === services.length ? 'Clear All' : 'Select All'}
                  </Text>
                </Pressable>
              </View>

              {services.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  vehicleType={vehicleType}
                  selectable
                  selected={selectedIds.includes(service.id)}
                  onPress={() => toggleService(service.id)}
                />
              ))}
            </View>
          )}

          {/* STEP 3: CUSTOMER DETAILS, ADDRESS & SCHEDULE */}
          {step === 2 && (
            <View>
              <Text style={styles.stepHeading}>Details & Schedule</Text>
              <Text style={styles.stepSub}>
                Tell us where and when our specialist should arrive.
              </Text>

              <FormInput
                label="Customer Name *"
                icon="person-outline"
                placeholder="Full name"
                value={customerName}
                onChangeText={setCustomerName}
                error={errors.customerName}
              />
              <FormInput
                label="Mobile Number *"
                icon="call-outline"
                placeholder="10-digit mobile number"
                value={customerMobile}
                onChangeText={setCustomerMobile}
                keyboardType="phone-pad"
                maxLength={13}
                error={errors.customerMobile}
              />
              <FormInput
                label="Doorstep Address *"
                icon="location-outline"
                placeholder="Flat/house no., building, street, area & landmark"
                value={address}
                onChangeText={setAddress}
                multiline
                error={errors.address}
              />

              <LocationMapPicker
                value={pickedLocation}
                onChange={setPickedLocation}
              />

              <Text style={styles.fieldLabel}>Select Date *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.dateScroll}
              >
                {dateOptions.map((d) => {
                  const active = d.isoDate === selectedDate;
                  return (
                    <Pressable
                      key={d.isoDate}
                      onPress={() => setSelectedDate(d.isoDate)}
                      style={[styles.dateChip, active && styles.dateChipActive]}
                    >
                      <Text style={[styles.dateDay, active && styles.textOnGold]}>
                        {d.isToday ? 'TODAY' : d.dayShort.toUpperCase()}
                      </Text>
                      <Text style={[styles.dateNum, active && styles.textOnGold]}>
                        {d.dayNum}
                      </Text>
                      <Text style={[styles.dateMonth, active && styles.textOnGold]}>
                        {d.monthShort}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Select Time Slot *</Text>
              <View style={styles.slotGrid}>
                {TIME_SLOTS.map((slot) => {
                  const available = isSlotAvailable(selectedDate, slot);
                  const active = selectedTime === slot.label && available;
                  return (
                    <Pressable
                      key={slot.label}
                      disabled={!available}
                      onPress={() => setSelectedTime(slot.label)}
                      style={[
                        styles.slotChip,
                        active && styles.slotChipActive,
                        !available && styles.slotChipDisabled,
                      ]}
                    >
                      <Text
                        style={[
                          styles.slotText,
                          active && styles.textOnGold,
                          !available && styles.slotTextDisabled,
                        ]}
                      >
                        {slot.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {errors.selectedTime && (
                <Text style={styles.inlineError}>{errors.selectedTime}</Text>
              )}

              <View style={{ marginTop: 16 }}>
                <FormInput
                  label="Special Instructions (Optional)"
                  icon="chatbox-ellipses-outline"
                  placeholder="Parking bay number, gate code, water/power note..."
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                />
              </View>
            </View>
          )}

          {/* STEP 4: REVIEW & CONFIRM */}
          {step === 3 && (
            <View>
              <Text style={styles.stepHeading}>Review & Confirm</Text>
              <Text style={styles.stepSub}>
                Double-check your booking details before confirming.
              </Text>

              {!user && (
                <Pressable
                  onPress={() =>
                    navigation.navigate('CustomerAuth', {
                      initialMode: 'login',
                      redirectTo: 'Book',
                    })
                  }
                  style={styles.authWarning}
                >
                  <Ionicons name="lock-closed" size={18} color={COLORS.goldLight} />
                  <Text style={styles.authWarningText}>
                    Please sign in or register to submit this booking to our team.
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.goldLight} />
                </Pressable>
              )}

              <View style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <MaterialCommunityIcons name="car" size={18} color={COLORS.gold} />
                  <Text style={styles.reviewTitle}>Vehicle & Schedule</Text>
                </View>
                <Text style={styles.reviewMain}>
                  {vehicleType}
                  {vehicleModel.trim() ? ` • ${vehicleModel.trim()}` : ''}
                </Text>
                <Text style={styles.reviewMeta}>
                  {formatReadableDate(selectedDate)} at {selectedTime}
                </Text>
                <Text style={styles.reviewMeta}>
                  Estimated duration: {formatDuration(totalDuration)}
                </Text>
              </View>

              <View style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Ionicons name="location" size={18} color={COLORS.gold} />
                  <Text style={styles.reviewTitle}>Customer & Address</Text>
                </View>
                <Text style={styles.reviewMain}>
                  {customerName.trim()} • +91 {customerMobile.trim()}
                </Text>
                <Text style={styles.reviewMeta}>{address.trim()}</Text>
                {notes.trim() ? (
                  <Text style={styles.reviewNote}>Note: {notes.trim()}</Text>
                ) : null}
              </View>

              <View style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <MaterialCommunityIcons name="shimmer" size={18} color={COLORS.gold} />
                  <Text style={styles.reviewTitle}>
                    Selected Services ({selectedServices.length})
                  </Text>
                </View>
                {selectedServices.map((svc) => (
                  <View key={svc.id} style={styles.lineItem}>
                    <Text style={styles.lineName}>{svc.name}</Text>
                    <Text style={styles.linePrice}>
                      {formatCurrency(getServicePrice(svc, vehicleType))}
                    </Text>
                  </View>
                ))}
                <View style={styles.totalDivider} />
                <View style={styles.lineItem}>
                  <Text style={styles.totalLabel}>Total Amount</Text>
                  <Text style={styles.totalValue}>{formatCurrency(totalPrice)}</Text>
                </View>
              </View>

              {/* Payment Option Card */}
              <View style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Ionicons name="wallet-outline" size={18} color={COLORS.gold} />
                  <Text style={styles.reviewTitle}>Payment Option</Text>
                </View>

                <Pressable
                  onPress={() => {
                    setPaymentMode('advance');
                    setPaymentError(null);
                    setActionError(null);
                  }}
                  style={[
                    styles.payOption,
                    paymentMode === 'advance' && styles.payOptionActive,
                  ]}
                >
                  <Ionicons
                    name={
                      paymentMode === 'advance'
                        ? 'radio-button-on'
                        : 'radio-button-off'
                    }
                    size={20}
                    color={
                      paymentMode === 'advance' ? COLORS.goldLight : COLORS.textMuted
                    }
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.payOptionTitle}>
                      Pay {formatCurrency(Math.min(ADVANCE_AMOUNT, totalPrice))} Advance Online (UPI)
                    </Text>
                    <Text style={styles.payOptionSub}>
                      Balance {formatCurrency(Math.max(0, totalPrice - ADVANCE_AMOUNT))} payable after service
                    </Text>
                  </View>
                </Pressable>

                {paymentMode === 'advance' && (
                  <View style={styles.upiBox}>
                    <Text style={styles.upiIdLabel}>
                      UPI ID: <Text style={styles.upiIdValue}>{OWNER_UPI_ID}</Text>
                    </Text>
                    <Pressable
                      onPress={() =>
                        openUpiApp(
                          Math.min(ADVANCE_AMOUNT, totalPrice),
                          'DYNAMO DETAILING Booking Advance'
                        )
                      }
                      style={styles.upiPayBtn}
                    >
                      <Ionicons name="flash" size={16} color={COLORS.textOnGold} />
                      <Text style={styles.upiPayBtnText}>
                        Pay {formatCurrency(Math.min(ADVANCE_AMOUNT, totalPrice))} via UPI App
                      </Text>
                    </Pressable>
                    <FormInput
                      label="UTR / Transaction ID *"
                      placeholder="e.g. 436123456789 (after paying)"
                      value={utrRef}
                      onChangeText={(txt) => {
                        setUtrRef(txt);
                        if (paymentError) setPaymentError(null);
                        if (actionError) setActionError(null);
                      }}
                      autoCapitalize="characters"
                      icon="receipt-outline"
                    />
                    {paymentError ? (
                      <Text style={styles.payErrorText}>{paymentError}</Text>
                    ) : null}
                  </View>
                )}

                <Pressable
                  onPress={() => {
                    setPaymentMode('cod');
                    setPaymentError(null);
                    setActionError(null);
                  }}
                  style={[
                    styles.payOption,
                    paymentMode === 'cod' && styles.payOptionActive,
                    { marginTop: 8 },
                  ]}
                >
                  <Ionicons
                    name={
                      paymentMode === 'cod'
                        ? 'radio-button-on'
                        : 'radio-button-off'
                    }
                    size={20}
                    color={
                      paymentMode === 'cod' ? COLORS.goldLight : COLORS.textMuted
                    }
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.payOptionTitle}>
                      Pay Full After Service
                    </Text>
                    <Text style={styles.payOptionSub}>
                      Pay {formatCurrency(totalPrice)} (Cash / UPI) at your doorstep
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>

        {actionError ? (
          <View style={styles.actionErrorBanner}>
            <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
            <Text style={styles.actionErrorText}>{actionError}</Text>
          </View>
        ) : null}

        {/* Sticky Bottom Action Bar */}
        <View style={styles.bottomBar}>
          <View style={styles.bottomInfo}>
            <Text style={styles.bottomLabel}>
              {selectedIds.length} service{selectedIds.length === 1 ? '' : 's'} • {vehicleType}
            </Text>
            <Text style={styles.bottomTotal}>{formatCurrency(totalPrice)}</Text>
          </View>
          <GoldButton
            title={
              step === 3
                ? user
                  ? 'Confirm Booking'
                  : 'Sign In to Confirm'
                : 'Continue'
            }
            onPress={step === 3 ? handleConfirmBooking : handleNext}
            loading={submitting}
            style={{ minWidth: 168 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: SPACING.lg,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.goldMuted,
  },
  stepDotDone: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.gold,
  },
  stepNum: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  stepNumActive: {
    color: COLORS.goldLight,
  },
  stepLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: COLORS.goldLight,
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 28,
  },
  stepHeading: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  stepSub: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    marginTop: 4,
    marginBottom: 16,
  },
  goldText: {
    color: COLORS.goldLight,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  selectAllText: {
    color: COLORS.goldLight,
    fontSize: 12,
    fontWeight: '700',
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 9,
  },
  dateScroll: {
    gap: 9,
    paddingBottom: 4,
  },
  dateChip: {
    width: 64,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 2,
  },
  dateChipActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  dateDay: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  dateNum: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  dateMonth: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  textOnGold: {
    color: COLORS.textOnGold,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  slotChip: {
    width: '31%',
    minWidth: 96,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  slotChipActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  slotChipDisabled: {
    opacity: 0.35,
  },
  slotText: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  slotTextDisabled: {
    textDecorationLine: 'line-through',
  },
  inlineError: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 6,
  },
  authWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    borderRadius: RADIUS.md,
    padding: 13,
    marginBottom: 14,
  },
  authWarningText: {
    flex: 1,
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  reviewCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  reviewTitle: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  reviewMain: {
    color: COLORS.text,
    fontSize: 15.5,
    fontWeight: '700',
  },
  reviewMeta: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18,
  },
  reviewNote: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 6,
    fontStyle: 'italic',
  },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  lineName: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    flex: 1,
    paddingRight: 10,
  },
  linePrice: {
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  totalDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 10,
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  totalValue: {
    color: COLORS.goldLight,
    fontSize: 20,
    fontWeight: '800',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    backgroundColor: COLORS.bgElevated,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 12,
  },
  bottomInfo: {
    flex: 1,
  },
  bottomLabel: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  bottomTotal: {
    color: COLORS.goldLight,
    fontSize: 20,
    fontWeight: '800',
  },
  confirmContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  successCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successEyebrow: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  successTitle: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 6,
  },
  successSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 22,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.lg,
    gap: 10,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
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
    fontSize: 20,
    fontWeight: '800',
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: '#121210',
  },
  payOptionActive: {
    borderColor: COLORS.goldBorderStrong,
    backgroundColor: '#1F1A0F',
  },
  payOptionTitle: {
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  payOptionSub: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    marginTop: 2,
  },
  upiBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    backgroundColor: '#14120C',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    gap: 10,
  },
  upiIdLabel: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
  },
  upiIdValue: {
    color: COLORS.goldBright,
    fontWeight: '800',
  },
  upiPayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.goldLight,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
  upiPayBtnText: {
    color: COLORS.textOnGold,
    fontSize: 13.5,
    fontWeight: '800',
  },
  payErrorText: {
    color: COLORS.danger,
    fontSize: 12,
    lineHeight: 17,
  },
  actionErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 90, 95, 0.4)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  actionErrorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
});
