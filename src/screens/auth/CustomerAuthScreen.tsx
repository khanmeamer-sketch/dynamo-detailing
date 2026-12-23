import React, { useState } from 'react';
import {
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
import { BrandLogo } from '../../components/BrandLogo';
import { GoldButton } from '../../components/GoldButton';
import { COLORS, GRADIENTS, RADIUS, SPACING } from '../../theme/theme';

type Props = NativeStackScreenProps<CustomerStackParamList, 'CustomerAuth'>;

export const CustomerAuthScreen: React.FC<Props> = ({ navigation }) => {
  const { signInWithGoogle, authNotice } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setError(null);
    try {
      setSubmitting(true);
      await signInWithGoogle();
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LinearGradient colors={GRADIENTS.hero} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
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
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons
              name="account-check-outline"
              size={38}
              color={COLORS.goldLight}
            />
          </View>

          <Text style={styles.heading}>Customer Sign In</Text>
          <Text style={styles.subheading}>
            Continue with your Google account to book doorstep washes, save your address, and track every booking live across devices.
          </Text>

          <View style={styles.card}>
            {(error || authNotice) && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.errorText}>{error || authNotice}</Text>
              </View>
            )}

            <GoldButton
              title="Continue with Google"
              onPress={handleGoogleLogin}
              loading={submitting}
              icon={
                <Ionicons name="logo-google" size={18} color={COLORS.textOnGold} />
              }
            />

            <View style={styles.benefits}>
              <View style={styles.benefitRow}>
                <Ionicons name="cloud-done-outline" size={16} color={COLORS.gold} />
                <Text style={styles.benefitText}>
                  Bookings sync instantly to our live team dashboard
                </Text>
              </View>
              <View style={styles.benefitRow}>
                <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.gold} />
                <Text style={styles.benefitText}>
                  Secured by Google & Firebase Authentication
                </Text>
              </View>
              <View style={styles.benefitRow}>
                <Ionicons name="time-outline" size={16} color={COLORS.gold} />
                <Text style={styles.benefitText}>
                  Live status tracking from Pending to Completed
                </Text>
              </View>
            </View>

            {Platform.OS === 'web' && (
              <Text style={styles.popupNote}>
                If the sign-in popup is blocked, open this link directly in Chrome or Safari.
              </Text>
            )}
          </View>

          <Pressable
            onPress={() => navigation.navigate('AdminLogin')}
            style={styles.adminEntry}
          >
            <MaterialCommunityIcons name="shield-crown" size={18} color={COLORS.gold} />
            <Text style={styles.adminEntryText}>
              Owner / Staff? Open <Text style={styles.adminLink}>Admin Portal</Text>
            </Text>
            <Ionicons name="chevron-forward" size={15} color={COLORS.gold} />
          </Pressable>
        </ScrollView>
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
    paddingTop: 22,
    paddingBottom: 40,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  heading: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    textAlign: 'center',
  },
  subheading: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 22,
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
  benefits: {
    marginTop: 18,
    gap: 10,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  benefitText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    flex: 1,
  },
  popupNote: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 16,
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
