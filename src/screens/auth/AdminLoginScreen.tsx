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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CustomerStackParamList } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { FormInput } from '../../components/FormInput';
import { GoldButton } from '../../components/GoldButton';
import { COLORS, GRADIENTS, RADIUS, SPACING } from '../../theme/theme';

type Props = NativeStackScreenProps<CustomerStackParamList, 'AdminLogin'>;

export const AdminLoginScreen: React.FC<Props> = ({ navigation }) => {
  const { loginAsAdmin } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    if (!identifier.trim() || !password) {
      setError('Enter both administrator email/mobile and password.');
      return;
    }
    try {
      setSubmitting(true);
      await loginAsAdmin(identifier, password);
      // RootNavigator automatically switches to AdminNavigator once role === 'admin'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid admin credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LinearGradient colors={GRADIENTS.adminHero} style={styles.flex}>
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
            <View style={styles.badge}>
              <MaterialCommunityIcons name="shield-lock" size={14} color={COLORS.gold} />
              <Text style={styles.badgeText}>RESTRICTED ACCESS</Text>
            </View>
            <View style={{ width: 38 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.iconHero}>
              <LinearGradient
                colors={GRADIENTS.gold}
                style={styles.iconOuter}
              >
                <View style={styles.iconInner}>
                  <MaterialCommunityIcons
                    name="shield-crown"
                    size={34}
                    color={COLORS.goldLight}
                  />
                </View>
              </LinearGradient>
            </View>

            <Text style={styles.heading}>Admin Portal</Text>
            <Text style={styles.subheading}>
              Manage bookings, accept or reject requests, update service statuses, and adjust Hatchback / Sedan / SUV pricing.
            </Text>

            <View style={styles.card}>
              {error && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorBannerText}>{error}</Text>
                </View>
              )}

              <FormInput
                label="Admin Email or Mobile"
                icon="person-outline"
                placeholder="admin@dynamodetailing.com"
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <FormInput
                label="Admin Password"
                icon="key-outline"
                placeholder="Enter admin password"
                value={password}
                onChangeText={setPassword}
                isPassword
              />

              <GoldButton
                title="Enter Admin Panel"
                onPress={handleLogin}
                loading={submitting}
                icon={<MaterialCommunityIcons name="shield-check" size={18} color={COLORS.textOnGold} />}
                style={{ marginTop: 8 }}
              />
            </View>

            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={18} color={COLORS.gold} />
              <Text style={styles.noteText}>
                Customer accounts cannot access this portal. Sign in with the seeded administrator account:{'\n'}
                <Text style={styles.noteStrong}>admin@dynamodetailing.com</Text> (or <Text style={styles.noteStrong}>9999999999</Text>){'\n'}
                Password: <Text style={styles.noteStrong}>Admin@123</Text>
              </Text>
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
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    color: COLORS.goldLight,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 18,
    paddingBottom: 40,
  },
  iconHero: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconOuter: {
    width: 72,
    height: 72,
    borderRadius: 22,
    padding: 2,
  },
  iconInner: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: '#12100B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  subheading: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.lg,
  },
  errorBanner: {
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
  errorBannerText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 20,
    padding: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  noteText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 19,
  },
  noteStrong: {
    color: COLORS.goldLight,
    fontWeight: '700',
  },
});
