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
import { COLORS, GRADIENTS, RADIUS, SPACING } from '../../theme/theme';
import {
  validateEmail,
  validateMobile,
  validateName,
  validatePassword,
} from '../../utils/validation';

type Props = NativeStackScreenProps<CustomerStackParamList, 'CustomerAuth'>;

export const CustomerAuthScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loginAsCustomer, registerAsCustomer } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(
    route.params?.initialMode ?? 'login'
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Fields
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');

  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setFormError(null);
    setErrors({});
  };

  const handleLogin = async () => {
    setFormError(null);
    const nextErrors: Record<string, string | null> = {
      identifier: identifier.trim() ? null : 'Enter your mobile number or email.',
      password: validatePassword(password, false),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      setSubmitting(true);
      await loginAsCustomer(identifier, password);
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    setFormError(null);
    const nextErrors: Record<string, string | null> = {
      name: validateName(name),
      mobile: validateMobile(mobile),
      email: validateEmail(email, false),
      password: validatePassword(password, true),
      confirmPassword:
        confirmPassword !== password ? 'Passwords do not match.' : null,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      setSubmitting(true);
      await registerAsCustomer({
        name,
        mobile,
        email: email.trim() || undefined,
        password,
        defaultAddress: defaultAddress.trim(),
      });
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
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
            <Text style={styles.heading}>
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </Text>
            <Text style={styles.subheading}>
              {mode === 'login'
                ? 'Sign in to book doorstep detailing and track your live service status.'
                : 'Register in seconds to schedule washes and manage your vehicle history.'}
            </Text>

            {/* Segmented Mode Switcher */}
            <View style={styles.switcher}>
              <Pressable
                onPress={() => switchMode('login')}
                style={[styles.switchTab, mode === 'login' && styles.switchTabActive]}
              >
                <Text
                  style={[
                    styles.switchText,
                    mode === 'login' && styles.switchTextActive,
                  ]}
                >
                  Login
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchMode('register')}
                style={[
                  styles.switchTab,
                  mode === 'register' && styles.switchTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    mode === 'register' && styles.switchTextActive,
                  ]}
                >
                  Register
                </Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              {formError && (
                <View style={styles.bannerError}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.bannerErrorText}>{formError}</Text>
                </View>
              )}

              {mode === 'login' ? (
                <>
                  <FormInput
                    label="Mobile Number or Email"
                    icon="person-outline"
                    placeholder="9876543210 or you@example.com"
                    value={identifier}
                    onChangeText={setIdentifier}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    error={errors.identifier}
                  />
                  <FormInput
                    label="Password"
                    icon="lock-closed-outline"
                    placeholder="Enter your password"
                    value={password}
                    onChangeText={setPassword}
                    isPassword
                    error={errors.password}
                  />
                  <GoldButton
                    title="Sign In"
                    onPress={handleLogin}
                    loading={submitting}
                    style={{ marginTop: 6 }}
                  />
                </>
              ) : (
                <>
                  <FormInput
                    label="Full Name"
                    icon="person-outline"
                    placeholder="e.g. Rohan Sharma"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    error={errors.name}
                  />
                  <FormInput
                    label="Mobile Number"
                    icon="call-outline"
                    placeholder="10-digit mobile number"
                    value={mobile}
                    onChangeText={setMobile}
                    keyboardType="phone-pad"
                    maxLength={13}
                    error={errors.mobile}
                  />
                  <FormInput
                    label="Email (Optional)"
                    icon="mail-outline"
                    placeholder="you@example.com"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    error={errors.email}
                  />
                  <FormInput
                    label="Default Address (Optional)"
                    icon="location-outline"
                    placeholder="Flat no., society, street, landmark"
                    value={defaultAddress}
                    onChangeText={setDefaultAddress}
                    multiline
                  />
                  <FormInput
                    label="Password"
                    icon="lock-closed-outline"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChangeText={setPassword}
                    isPassword
                    error={errors.password}
                  />
                  <FormInput
                    label="Confirm Password"
                    icon="shield-checkmark-outline"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    isPassword
                    error={errors.confirmPassword}
                  />
                  <GoldButton
                    title="Create Account"
                    onPress={handleRegister}
                    loading={submitting}
                    style={{ marginTop: 6 }}
                  />
                </>
              )}
            </View>

            {/* Separate Admin Portal Entry */}
            <Pressable
              onPress={() => navigation.navigate('AdminLogin')}
              style={styles.adminEntry}
            >
              <Ionicons name="shield-outline" size={16} color={COLORS.gold} />
              <Text style={styles.adminEntryText}>
                Are you staff? Open <Text style={styles.adminLink}>Admin Portal</Text>
              </Text>
              <Ionicons name="chevron-forward" size={15} color={COLORS.gold} />
            </Pressable>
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
    paddingBottom: 40,
    paddingTop: 8,
  },
  heading: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subheading: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20,
  },
  switcher: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: 18,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  switchTabActive: {
    backgroundColor: COLORS.gold,
  },
  switchText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  switchTextActive: {
    color: COLORS.textOnGold,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: SPACING.lg,
  },
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 95, 0.35)',
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 14,
  },
  bannerErrorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  adminEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  adminEntryText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  adminLink: {
    color: COLORS.goldLight,
    fontWeight: '700',
  },
});
