import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { VEHICLE_META, VehicleType } from '../types';
import { COLORS, RADIUS } from '../theme/theme';

interface VehicleCardProps {
  type: VehicleType;
  selected: boolean;
  onSelect: (type: VehicleType) => void;
  layout?: 'row' | 'grid';
  startingPrice?: number;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  type,
  selected,
  onSelect,
  layout = 'row',
  startingPrice,
}) => {
  const meta = VEHICLE_META[type];

  const handlePress = () => {
    Haptics.selectionAsync().catch(() => {});
    onSelect(type);
  };

  if (layout === 'grid') {
    return (
      <Pressable
        onPress={handlePress}
        style={[styles.gridCard, selected && styles.selectedCard]}
      >
        <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
          <MaterialCommunityIcons
            name={meta.icon as keyof typeof MaterialCommunityIcons.glyphMap}
            size={24}
            color={selected ? COLORS.textOnGold : COLORS.gold}
          />
        </View>
        <Text style={[styles.gridTitle, selected && styles.titleSelected]}>{type}</Text>
        <Text style={styles.gridSubtitle} numberOfLines={1}>
          {startingPrice !== undefined ? `From ₹${startingPrice}` : meta.subtitle}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.rowCard, selected && styles.selectedCard]}
    >
      <View style={[styles.iconCircleLg, selected && styles.iconCircleSelected]}>
        <MaterialCommunityIcons
          name={meta.icon as keyof typeof MaterialCommunityIcons.glyphMap}
          size={28}
          color={selected ? COLORS.textOnGold : COLORS.gold}
        />
      </View>
      <View style={styles.info}>
        <Text style={[styles.rowTitle, selected && styles.titleSelected]}>{type}</Text>
        <Text style={styles.rowSubtitle}>{meta.subtitle}</Text>
        <Text style={styles.examples}>{meta.examples}</Text>
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected && <View style={styles.radioDot} />}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  gridCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
    marginBottom: 12,
  },
  selectedCard: {
    borderColor: COLORS.gold,
    backgroundColor: '#1B1810',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleLg: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleSelected: {
    backgroundColor: COLORS.gold,
  },
  gridTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  gridSubtitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  info: {
    flex: 1,
  },
  rowTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  titleSelected: {
    color: COLORS.goldLight,
  },
  rowSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  examples: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: COLORS.gold,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.gold,
  },
});
