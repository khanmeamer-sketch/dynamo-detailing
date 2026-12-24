import React, { useCallback, useState } from 'react';
import {
  Alert,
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
import { CustomerStackParamList, CustomerTabParamList } from '../../types';
import { getCustomerBookings } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { FormInput } from '../../components/FormInput';
import { GoldButton } from '../../components/GoldButton';
import { COLORS, RADIUS, SPACING, formatCurrency } from '../../theme/theme';
import { validateEmail, validateName } from '../../utils/validation';

type Props = CompositeScreenProps<
  BottomTabScreenProps<CustomerTabParamList, 'Profile'>,
  NativeStackScreenProps<CustomerStackParamList>
>;

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { user, updateProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [mobile, setMobile] = useState(user?.mobile ?? '');
  const [defaultAddress, setDefaultAddress] = useState(user?.defaultAddress ?? '');
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const [stats, setStats] = useState({ total: 0, completed: 0, spent: 0 });

  useFocusEffect(
    useCallback(() => {
      if (user && user.role === 'customer') {
        setName(user.name);
        setMobile(user.mobile);
        setDefaultAddress(user.defaultAddress);
        getCustomerBookings(user.id).then((list) => {
          const completed = list.filter((b) => b.status === 'Completed').length;
          const spent = list
            .filter((b) => b.status !== 'Rejected' && b.status !== 'Cancelled')
            .reduce((sum, b) => sum + b.totalPrice, 0);
          setStats({ total: list.length, completed, spent });
        });
      }
    }, [user])
  );

  const handleSave = async () => {
    const nextErrors = {
      name: validateName(name),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      setSaving(true);
      await updateProfile({ name, mobile, defaultAddress });
      setEditing(false);
      Alert.alert('Profile Updated', 'Your details have been saved to the cloud.');
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to save profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to log out?')) {
        logout();
      }
      return;
    }
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={[styles.header, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
        <Text style={styles.title}>Profile</Text>
        {user && user.role === 'customer' && (
          <Pressable
            onPress={handleLogout}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 11,
              paddingVertical: 7,
              borderRadius: RADIUS.pill,
              backgroundColor: COLORS.dangerBg,
              borderWidth: 1,
              borderColor: 'rgba(255, 90, 95, 0.45)',
            }}
          >
            <Ionicons name="log-out-outline" size={15} color={COLORS.danger} />
            <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '700' }}>
              Log Out
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!user || user.role !== 'customer' ? (
          <View style={styles.guestCard}>
            <View style={styles.avatar}>
              <Ionicons name="person-outline" size={34} color={COLORS.gold} />
            </View>
            <Text style={styles.guestTitle}>Welcome to DYNAMO DETAILING</Text>
            <Text style={styles.guestSub}>
              Sign in or create an account to manage bookings, saved addresses, and live service tracking.
            </Text>
            <GoldButton
              title="Sign In / Sign Up"
              onPress={() => navigation.navigate('CustomerAuth', { initialMode: 'register' })}
              style={{ width: '100%', marginTop: 16 }}
            />
          </View>
        ) : (
          <>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.name.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userMeta}>+91 {user.mobile}</Text>
                {user.email ? (
                  <Text style={styles.userMeta}>{user.email}</Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => setEditing((prev) => !prev)}
                style={styles.editBtn}
              >
                <Ionicons
                  name={editing ? 'close' : 'create-outline'}
                  size={18}
                  color={COLORS.goldLight}
                />
              </Pressable>
            </View>

            {/* Booking Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Bookings</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.completed}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: COLORS.goldLight }]}>
                  {formatCurrency(stats.spent)}
                </Text>
                <Text style={styles.statLabel}>Total Value</Text>
              </View>
            </View>

            {editing && (
              <View style={styles.editCard}>
                <Text style={styles.cardHeading}>Edit Account Details</Text>
                <FormInput
                  label="Full Name"
                  icon="person-outline"
                  value={name}
                  onChangeText={setName}
                  error={errors.name}
                />
                <FormInput
                  label="Mobile Number"
                  icon="call-outline"
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="phone-pad"
                  maxLength={13}
                  placeholder="10-digit mobile number"
                />
                <FormInput
                  label="Default Address"
                  icon="location-outline"
                  value={defaultAddress}
                  onChangeText={setDefaultAddress}
                  multiline
                />
                <GoldButton
                  title="Save Changes"
                  onPress={handleSave}
                  loading={saving}
                />
              </View>
            )}

            <View style={styles.menuCard}>
              <Pressable
                onPress={() => navigation.navigate('Bookings')}
                style={styles.menuRow}
              >
                <Ionicons name="receipt-outline" size={20} color={COLORS.gold} />
                <Text style={styles.menuLabel}>Booking History</Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </Pressable>
              <View style={styles.menuDivider} />
              <Pressable
                onPress={() => navigation.navigate('Book')}
                style={styles.menuRow}
              >
                <MaterialCommunityIcons name="car-wash" size={20} color={COLORS.gold} />
                <Text style={styles.menuLabel}>Book Doorstep Wash</Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </Pressable>
            </View>

            <GoldButton
              title="Sign Out"
              variant="danger"
              onPress={handleLogout}
              icon={<Ionicons name="log-out-outline" size={18} color={COLORS.danger} />}
              style={{ marginTop: 14 }}
            />
          </>
        )}

        <Text style={styles.version}>DYNAMO DETAILING v1.0.0</Text>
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
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  scroll: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  guestCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  guestTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 12,
    textAlign: 'center',
  },
  guestSub: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: 16,
    marginBottom: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.goldLight,
    fontSize: 24,
    fontWeight: '800',
  },
  userName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  userMeta: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  editCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  cardHeading: {
    color: COLORS.goldLight,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  menuCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },
  menuLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '600',
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#17140D',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    padding: 15,
    marginTop: 22,
  },
  adminIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminTitle: {
    color: COLORS.goldLight,
    fontSize: 15,
    fontWeight: '800',
  },
  adminSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  version: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 24,
    letterSpacing: 1.2,
  },
});
