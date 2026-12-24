import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CustomerStackParamList } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/BrandLogo';
import { FormInput } from '../../components/FormInput';
import { GoldButton } from '../../components/GoldButton';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING } from '../../theme/theme';
import { validateMobile } from '../../utils/validation';

type Props = NativeStackScreenProps<CustomerStackParamList, 'CustomerAuth'>;

export const CustomerAuthScreen: React.FC<Props> = ({ navigation }) => {
  const { sendPhoneOtp, verifyPhoneOtp, clearPhoneOtp, signInWithGoogle, authNotice } =
    useAuth();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async () => {
    setError(null);
    const mobileErr = validateMobile(mobile);
    if (mobileErr) {
      setError(mobileErr);
      return;
    }

    try {
      setSubmitting(true);
      await sendPhoneOtp(mobile, 'recaptcha-container');
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    if (otp.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit OTP received on your mobile.');
      return;
    }

    try {
      setSubmitting(true);
      await verifyPhoneOtp(otp, name);
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeNumber = () => {
    clearPhoneOtp();
    setOtp('');
    setError(null);
    setStep('phone');
  };

  const handleGoogleLogin = async () => {
    setError(null);
    try {
      setGoogleLoading(true);
      await signInWithGoogle();
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <LinearGradient colors={GRADIENTS.hero} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
              hitSlop={10}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.text} />
            </Pressable>
            <BrandLogo compact />
            <View style={{ width: 38 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.iconCircle}>
              <Ionicons
                name={step === 'phone' ? 'phone-portrait-outline' : 'shield-checkmark-outline'}
                size={34}
                color={COLORS.goldLight}
              />
            </View>

            <Text style={styles.heading}>
              {step === 'phone' ? 'Sign In / Sign Up' : 'Verify Mobile OTP'}
            </Text>
            <Text style={styles.subheading}>
              {step === 'phone'
                ? 'Enter your mobile number to receive a 6-digit OTP and access your doorstep wash bookings.'
                : `Enter the 6-digit verification code sent to +91 ${mobile.replace(/\D/g, '')}.`}
            </Text>

            <View style={styles.card}>
              {(error || authNotice) && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{error || authNotice}</Text>
                </View>
              )}

              {step === 'phone' ? (
                <>
                  <FormInput
                    label="Full Name (For New Customers)"
                    icon="person-outline"
                    placeholder="e.g. Rahul Sharma"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                  />
                  <FormInput
                    label="Mobile Number (+91) *"
                    icon="call-outline"
                    placeholder="10-digit mobile number"
                    value={mobile}
                    onChangeText={(val) => setMobile(val.replace(/[^\d]/g, '').slice(0, 10))}
                    keyboardType="phone-pad"
                    maxLength={10}
                  />

                  <GoldButton
                    title="Send OTP"
                    onPress={handleSendOtp}
                    loading={submitting}
                    icon={
                      <Ionicons
                        name="chatbox-ellipses-outline"
                        size={18}
                        color={COLORS.textOnGold}
                      />
                    }
                    style={{ marginTop: 4 }}
                  />
                </>
              ) : (
                <>
                  <FormInput
                    label="6-Digit OTP *"
                    icon="keypad-outline"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChangeText={(val) => setOtp(val.replace(/[^\d]/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    maxLength={6}
                  />

                  <GoldButton
                    title="Verify & Continue"
                    onPress={handleVerifyOtp}
                    loading={submitting}
                    icon={
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color={COLORS.textOnGold}
                      />
                    }
                    style={{ marginTop: 4 }}
                  />

                  <View style={styles.otpActions}>
                    <Pressable onPress={handleChangeNumber} hitSlop={8}>
                      <Text style={styles.otpLink}>Change Number</Text>
                    </Pressable>
                    <Pressable onPress={handleSendOtp} hitSlop={8} disabled={submitting}>
                      <Text style={styles.otpLink}>Resend OTP</Text>
                    </Pressable>
                  </View>
                </>
              )}

              {/* Subtle Google Sign-In fallback (keeps owner login & alternate option working) */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <GoldButton
                title="Continue with Google"
                variant="secondary"
                onPress={handleGoogleLogin}
                loading={googleLoading}
                icon={
                  <Ionicons name="logo-google" size={17} color={COLORS.goldLight} />
                }
              />

              <View style={styles.benefits}>
                <View style={styles.benefitRow}>
                  <Ionicons name="cloud-done-outline" size={15} color={COLORS.gold} />
                  <Text style={styles.benefitText}>
                    Live order updates synced across your devices
                  </Text>
                </View>
                <View style={styles.benefitRow}>
                  <Ionicons name="shield-checkmark-outline" size={15} color={COLORS.gold} />
                  <Text style={styles.benefitText}>
                    Protected by Firebase Authentication
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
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
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 14,
    paddingBottom: 40,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  heading: {
    fontFamily: FONTS.display,
    color: COLORS.text,
    fontSize: 25,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  subheading: {
    fontFamily: FONTS.body,
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19.5,
    textAlign: 'center',
    marginTop: 7,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: SPACING.lg,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 95, 0.35)',
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  otpActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 4,
  },
  otpLink: {
    color: COLORS.goldLight,
    fontSize: 13,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  dividerText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  benefits: {
    marginTop: 16,
    gap: 9,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flex: 1,
  },
});
