import React, { useCallback, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { DashboardStats } from '../../types';
import { getDashboardStats } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/BrandLogo';
import { GoldButton } from '../../components/GoldButton';
import { COLORS, RADIUS, SPACING, formatCurrency } from '../../theme/theme';

export const AdminSettingsScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useFocusEffect(
    useCallback(() => {
      getDashboardStats().then(setStats);
    }, [])
  );

  const handleLogout = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Sign out of the Admin Panel?')) {
        logout();
      }
      return;
    }
    Alert.alert(
      'Log Out',
      'Sign out of the administrator account and return to the customer app?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ADMIN PANEL</Text>
        <Text style={styles.title}>Account & System</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.brandCard}>
          <BrandLogo subtitle="ADMINISTRATOR CONSOLE" />
          <View style={styles.adminBadge}>
            <MaterialCommunityIcons name="shield-crown" size={16} color={COLORS.gold} />
            <Text style={styles.adminName}>
              {user?.name} • {user?.email ?? user?.mobile}
            </Text>
          </View>
        </View>

        {stats && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Live Cloud Firestore Summary</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Total Bookings</Text>
              <Text style={styles.value}>{stats.totalBookings}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Registered Customers</Text>
              <Text style={styles.value}>{stats.totalCustomers}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Active Services</Text>
              <Text style={styles.value}>{stats.activeServices}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Completed Revenue</Text>
              <Text style={[styles.value, { color: COLORS.goldLight }]}>
                {formatCurrency(stats.totalRevenue)}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Cloud Sync & Security</Text>
          <Text style={styles.bodyText}>
            • Live multi-device sync via Cloud Firestore Enterprise (`dynamo-detailing-db`).{'\n'}
            • Authentication powered by Firebase Auth (Google Sign-In).{'\n'}
            • Role-separated access enforced by deployed Firestore Security Rules.
          </Text>
        </View>

        <GoldButton
          title="Sign Out of Admin Panel"
          variant="danger"
          onPress={handleLogout}
          icon={<Ionicons name="log-out-outline" size={18} color={COLORS.danger} />}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 1,
  },
  scroll: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  brandCard: {
    backgroundColor: '#17140D',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.lg,
    marginBottom: 14,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.2)',
  },
  adminName: {
    color: COLORS.goldLight,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
  },
  value: {
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '800',
  },
  bodyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 21,
  },
});
