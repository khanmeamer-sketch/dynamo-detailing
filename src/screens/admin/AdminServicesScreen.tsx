import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { Service } from '../../types';
import {
  createService,
  getServices,
  toggleServiceActive,
  updateService,
} from '../../database/db';
import { FormInput } from '../../components/FormInput';
import { GoldButton } from '../../components/GoldButton';
import { COLORS, RADIUS, SPACING, formatCurrency, formatDuration } from '../../theme/theme';
import { validateDuration, validatePrice } from '../../utils/validation';

const ICON_OPTIONS = [
  'car-wash',
  'vacuum',
  'speedometer',
  'air-conditioner',
  'car-door',
  'shimmer',
  'tire',
  'spray-bottle',
  'auto-fix',
];

export const AdminServicesScreen: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('car-wash');
  const [durationMins, setDurationMins] = useState('30');
  const [priceHatchback, setPriceHatchback] = useState('');
  const [priceSedan, setPriceSedan] = useState('');
  const [priceSuv, setPriceSuv] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saving, setSaving] = useState(false);

  const loadServices = useCallback(async () => {
    const list = await getServices(true);
    setServices(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadServices();
    } finally {
      setRefreshing(false);
    }
  };

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setIcon('car-wash');
    setDurationMins('30');
    setPriceHatchback('');
    setPriceSedan('');
    setPriceSuv('');
    setIsActive(true);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (svc: Service) => {
    setEditing(svc);
    setName(svc.name);
    setDescription(svc.description);
    setIcon(svc.icon || 'car-wash');
    setDurationMins(String(svc.durationMins));
    setPriceHatchback(String(svc.priceHatchback));
    setPriceSedan(String(svc.priceSedan));
    setPriceSuv(String(svc.priceSuv));
    setIsActive(svc.isActive);
    setErrors({});
    setModalOpen(true);
  };

  const handleToggleActive = async (svc: Service, nextValue: boolean) => {
    try {
      await toggleServiceActive(svc.id, nextValue);
      Haptics.selectionAsync().catch(() => {});
      await loadServices();
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update service status.'
      );
    }
  };

  const handleSave = async () => {
    const nextErrors: Record<string, string | null> = {
      name: name.trim().length < 2 ? 'Enter a valid service name.' : null,
      description:
        description.trim().length < 5 ? 'Enter a short service description.' : null,
      durationMins: validateDuration(durationMins),
      priceHatchback: validatePrice(priceHatchback, 'Hatchback'),
      priceSedan: validatePrice(priceSedan, 'Sedan'),
      priceSuv: validatePrice(priceSuv, 'SUV'),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const payload = {
      name: name.trim(),
      description: description.trim(),
      icon,
      durationMins: Number(durationMins),
      priceHatchback: Number(priceHatchback),
      priceSedan: Number(priceSedan),
      priceSuv: Number(priceSuv),
      isActive,
    };

    try {
      setSaving(true);
      if (editing) {
        await updateService(editing.id, payload);
      } else {
        await createService(payload);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not save service.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>ADMIN PANEL</Text>
          <Text style={styles.title}>Services & Pricing</Text>
          <Text style={styles.subtitle}>
            Changes update customer app pricing immediately
          </Text>
        </View>
        <GoldButton
          title="+ Add"
          size="sm"
          onPress={openCreateModal}
        />
      </View>

      <FlatList
        data={services}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.gold}
            colors={[COLORS.gold]}
          />
        }
        renderItem={({ item }) => (
          <View style={[styles.card, !item.isActive && styles.cardInactive]}>
            <View style={styles.cardTop}>
              <View style={styles.iconBox}>
                <MaterialCommunityIcons
                  name={
                    (item.icon as keyof typeof MaterialCommunityIcons.glyphMap) ||
                    'car-wash'
                  }
                  size={22}
                  color={COLORS.gold}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.svcName}>{item.name}</Text>
                <Text style={styles.svcMeta}>
                  {formatDuration(item.durationMins)} •{' '}
                  {item.isActive ? 'Visible to customers' : 'Hidden'}
                </Text>
              </View>
              <Switch
                value={item.isActive}
                onValueChange={(val) => handleToggleActive(item, val)}
                trackColor={{ false: '#2C2A25', true: COLORS.goldDeep }}
                thumbColor={item.isActive ? COLORS.goldLight : '#7D7A72'}
              />
            </View>

            <Text style={styles.svcDesc} numberOfLines={2}>
              {item.description}
            </Text>

            <View style={styles.priceGrid}>
              <View style={styles.priceCell}>
                <Text style={styles.priceLabel}>Hatchback</Text>
                <Text style={styles.priceVal}>{formatCurrency(item.priceHatchback)}</Text>
              </View>
              <View style={styles.priceCell}>
                <Text style={styles.priceLabel}>Sedan</Text>
                <Text style={styles.priceVal}>{formatCurrency(item.priceSedan)}</Text>
              </View>
              <View style={styles.priceCell}>
                <Text style={styles.priceLabel}>SUV</Text>
                <Text style={styles.priceVal}>{formatCurrency(item.priceSuv)}</Text>
              </View>
            </View>

            <GoldButton
              title="Edit Service & Prices"
              variant="secondary"
              size="sm"
              onPress={() => openEditModal(item)}
              icon={<Ionicons name="create-outline" size={16} color={COLORS.goldLight} />}
              style={{ marginTop: 12 }}
            />
          </View>
        )}
      />

      {/* Add / Edit Service Modal */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editing ? 'Edit Service & Prices' : 'Add New Service'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <FormInput
                label="Service Name *"
                icon="sparkles-outline"
                placeholder="e.g. Ceramic Quick Coat"
                value={name}
                onChangeText={setName}
                error={errors.name}
              />
              <FormInput
                label="Description *"
                icon="document-text-outline"
                placeholder="Short summary shown to customers"
                value={description}
                onChangeText={setDescription}
                multiline
                error={errors.description}
              />

              <Text style={styles.sectionLabel}>Vehicle-Specific Prices (₹) *</Text>
              <View style={styles.priceInputsRow}>
                <View style={{ flex: 1 }}>
                  <FormInput
                    label="Hatchback"
                    placeholder="349"
                    value={priceHatchback}
                    onChangeText={setPriceHatchback}
                    keyboardType="numeric"
                    error={errors.priceHatchback}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput
                    label="Sedan"
                    placeholder="449"
                    value={priceSedan}
                    onChangeText={setPriceSedan}
                    keyboardType="numeric"
                    error={errors.priceSedan}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput
                    label="SUV"
                    placeholder="549"
                    value={priceSuv}
                    onChangeText={setPriceSuv}
                    keyboardType="numeric"
                    error={errors.priceSuv}
                  />
                </View>
              </View>

              <FormInput
                label="Duration (Minutes) *"
                icon="time-outline"
                placeholder="30"
                value={durationMins}
                onChangeText={setDurationMins}
                keyboardType="number-pad"
                error={errors.durationMins}
              />

              <Text style={styles.sectionLabel}>Icon</Text>
              <View style={styles.iconRow}>
                {ICON_OPTIONS.map((opt) => {
                  const active = icon === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setIcon(opt)}
                      style={[styles.iconChoice, active && styles.iconChoiceActive]}
                    >
                      <MaterialCommunityIcons
                        name={opt as keyof typeof MaterialCommunityIcons.glyphMap}
                        size={20}
                        color={active ? COLORS.textOnGold : COLORS.gold}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.activeRow}>
                <Text style={styles.activeLabel}>Active & visible to customers</Text>
                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  trackColor={{ false: '#2C2A25', true: COLORS.goldDeep }}
                  thumbColor={isActive ? COLORS.goldLight : '#7D7A72'}
                />
              </View>

              <GoldButton
                title={editing ? 'Save Changes' : 'Create Service'}
                onPress={handleSave}
                loading={saving}
                style={{ marginTop: 10, marginBottom: 12 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#191916',
    gap: 10,
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '800',
    marginTop: 1,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 12,
  },
  cardInactive: {
    opacity: 0.65,
    borderColor: '#22211F',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svcName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  svcMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  svcDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 10,
  },
  priceGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  priceCell: {
    flex: 1,
    backgroundColor: '#121210',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingVertical: 9,
    alignItems: 'center',
  },
  priceLabel: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  priceVal: {
    color: COLORS.goldLight,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.bgElevated,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    padding: SPACING.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  priceInputsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  iconChoice: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconChoiceActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 10,
  },
  activeLabel: {
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '600',
  },
});
