import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Service, VehicleType, getServicePrice } from '../types';
import { COLORS, RADIUS, formatCurrency, formatDuration } from '../theme/theme';

interface ServiceCardProps {
  service: Service;
  vehicleType: VehicleType;
  selected?: boolean;
  onPress?: () => void;
  selectable?: boolean;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  vehicleType,
  selected = false,
  onPress,
  selectable = false,
}) => {
  const price = getServicePrice(service, vehicleType);

  const handlePress = () => {
    if (!onPress) return;
    Haptics.selectionAsync().catch(() => {});
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.card, selected && styles.cardSelected]}
    >
      <View style={[styles.iconBox, selected && styles.iconBoxSelected]}>
        <MaterialCommunityIcons
          name={
            (service.icon as keyof typeof MaterialCommunityIcons.glyphMap) || 'car-wash'
          }
          size={22}
          color={selected ? COLORS.textOnGold : COLORS.gold}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={1}>
            {service.name}
          </Text>
          <Text style={styles.price}>{formatCurrency(price)}</Text>
        </View>
        <Text style={styles.desc} numberOfLines={2}>
          {service.description}
        </Text>
        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.metaText}>{formatDuration(service.durationMins)}</Text>
          </View>
          <Text style={styles.vehicleTag}>{vehicleType}</Text>
          {selectable && (
            <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
              {selected && <Ionicons name="checkmark" size={14} color={COLORS.textOnGold} />}
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 11,
    gap: 12,
  },
  cardSelected: {
    borderColor: COLORS.gold,
    backgroundColor: '#1B1810',
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: {
    backgroundColor: COLORS.gold,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  nameSelected: {
    color: COLORS.goldLight,
  },
  price: {
    color: COLORS.goldLight,
    fontSize: 16,
    fontWeight: '800',
  },
  desc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 9,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#121212',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  vehicleTag: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
});
