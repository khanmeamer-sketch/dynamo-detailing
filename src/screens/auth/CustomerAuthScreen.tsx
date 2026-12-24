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
import { validateMobile, validateName } from '../../utils/validation';

type Props = NativeStackScreenProps<CustomerStackParamList, 'CustomerAuth'>;

export const CustomerAuthScreen: React.FC<Props> = ({ navigation }) => {
  const { signInWithMobileOnly, signInWithGoogle, authNotice } = useAuth();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMobileContinue = async () => {
    setError(null);
    const nameErr = validateName(name);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const mobileErr = validateMobile(mobile);
    if (mobileErr) {
      setError(mobileErr);
      return;
    }

    try {
      setSubmitting(true);
      await signInWithMobileOnly(name, mobile);
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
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
                name="call-outline"
                size={32}
                color={COLORS.goldLight}
              />
            </View>

            <Text style={styles.heading}>Sign In / Sign Up</Text>
            <Text style={styles.subheading}>
              Enter your name and 10-digit mobile number to book doorstep car detailing instantly — no OTP or email needed.
            </Text>

            <View style={styles.card}>
              {(error || authNotice) && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{error || authNotice}</Text>
                </View>
              )}

              <FormInput
                label="Full Name *"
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
                onChangeText={(val) =>
                  setMobile(val.replace(/[^\d]/g, '').slice(0, 10))
                }
                keyboardType="phone-pad"
                maxLength={10}
              />

              <GoldButton
                title="Continue"
                onPress={handleMobileContinue}
                loading={submitting}
                icon={
                  <Ionicons
                    name="arrow-forward-circle-outline"
                    size={19}
                    color={COLORS.textOnGold}
                  />
                }
                style={{ marginTop: 4 }}
              />

              {/* Subtle Google Sign-In option (keeps owner login working seamlessly) */}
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
                  <Ionicons name="flash-outline" size={15} color={COLORS.gold} />
                  <Text style={styles.benefitText}>
                    Instant access — no OTP or password required
                  </Text>
                </View>
                <View style={styles.benefitRow}>
                  <Ionicons name="cloud-done-outline" size={15} color={COLORS.gold} />
                  <Text style={styles.benefitText}>
                    Live order tracking synced across devices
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
    paddingTop: 18,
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
