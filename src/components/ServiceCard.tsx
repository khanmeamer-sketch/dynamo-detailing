import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Service, VehicleType, getServicePrice } from '../types';
import { COLORS, FONTS, RADIUS, formatCurrency, formatDuration } from '../theme/theme';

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
    <Pressable onPress={handlePress} style={styles.wrap}>
      <LinearGradient
        colors={selected ? ['#241D0E', '#14110A'] : ['#151410', '#0C0B09']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, selected && styles.cardSelected]}
      >
        {selected && <View style={styles.selectedBar} />}
        <View style={[styles.iconBox, selected && styles.iconBoxSelected]}>
          <MaterialCommunityIcons
            name={
              (service.icon as keyof typeof MaterialCommunityIcons.glyphMap) || 'car-wash'
            }
            size={23}
            color={selected ? COLORS.textOnGold : COLORS.goldLight}
          />
        </View>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={1}>
              {service.name}
            </Text>
            <View style={styles.pricePill}>
              <Text style={styles.price}>{formatCurrency(price)}</Text>
            </View>
          </View>
          <Text style={styles.desc} numberOfLines={2}>
            {service.description}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Ionicons name="time-outline" size={11.5} color={COLORS.gold} />
              <Text style={styles.metaText}>{formatDuration(service.durationMins)}</Text>
            </View>
            <Text style={styles.vehicleTag}>{vehicleType.toUpperCase()}</Text>
            {selectable ? (
              <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
                {selected && <Ionicons name="checkmark" size={13} color={COLORS.textOnGold} />}
              </View>
            ) : (
              <Ionicons name="chevron-forward" size={15} color={COLORS.gold} />
            )}
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 11,
  },
  card: {
    flexDirection: 'row',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.14)',
    padding: 15,
    gap: 13,
    overflow: 'hidden',
  },
  cardSelected: {
    borderColor: COLORS.goldBorderStrong,
    shadowColor: COLORS.gold,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  selectedBar: {
    position: 'absolute',
    left: 0,
    top: 14,
    bottom: 14,
    width: 3,
    borderRadius: 2,
    backgroundColor: COLORS.goldLight,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: {
    backgroundColor: COLORS.goldLight,
    borderColor: COLORS.goldBright,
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
    fontFamily: FONTS.body,
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.15,
  },
  nameSelected: {
    color: COLORS.goldBright,
  },
  pricePill: {
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.28)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  price: {
    fontFamily: FONTS.body,
    color: COLORS.goldBright,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  desc: {
    fontFamily: FONTS.body,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17.5,
    marginTop: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 10,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  metaText: {
    fontFamily: FONTS.body,
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
  },
  vehicleTag: {
    fontFamily: FONTS.body,
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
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
    backgroundColor: COLORS.goldLight,
    borderColor: COLORS.goldLight,
  },
});
