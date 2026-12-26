import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { VEHICLE_META, VehicleType } from '../types';
import { COLORS, FONTS, GRADIENTS, RADIUS } from '../theme/theme';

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
      <Pressable onPress={handlePress} style={{ flex: 1 }}>
        <LinearGradient
          colors={selected ? ['#261F10', '#16120A'] : ['#161511', '#0D0C0A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gridCard, selected && styles.selectedCard]}
        >
          {selected && <View style={styles.activeTopLine} />}
          <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
            <MaterialCommunityIcons
              name={meta.icon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={25}
              color={selected ? COLORS.textOnGold : COLORS.goldLight}
            />
          </View>
          <Text
            style={[styles.gridTitle, selected && styles.titleSelected]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {type.toUpperCase()}
          </Text>
          <Text style={[styles.gridSubtitle, selected && styles.subtitleSelected]} numberOfLines={1}>
            {startingPrice !== undefined ? `From ₹${startingPrice}` : meta.subtitle}
          </Text>
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={handlePress} style={{ marginBottom: 12 }}>
      <LinearGradient
        colors={selected ? ['#261F10', '#14110A'] : ['#161511', '#0D0C0A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.rowCard, selected && styles.selectedCard]}
      >
        {selected && <View style={styles.activeLeftBar} />}
        <View style={[styles.iconCircleLg, selected && styles.iconCircleSelected]}>
          <MaterialCommunityIcons
            name={meta.icon as keyof typeof MaterialCommunityIcons.glyphMap}
            size={28}
            color={selected ? COLORS.textOnGold : COLORS.goldLight}
          />
        </View>
        <View style={styles.info}>
          <Text style={[styles.rowTitle, selected && styles.titleSelected]}>{type}</Text>
          <Text style={styles.rowSubtitle}>{meta.subtitle}</Text>
          <Text style={styles.examples}>{meta.examples}</Text>
        </View>
        <View style={[styles.radio, selected && styles.radioSelected]}>
          {selected && (
            <LinearGradient colors={GRADIENTS.gold} style={styles.radioDot} />
          )}
        </View>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  gridCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.14)',
    paddingVertical: 15,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 7,
    overflow: 'hidden',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.14)',
    padding: 16,
    gap: 14,
    overflow: 'hidden',
  },
  selectedCard: {
    borderColor: COLORS.goldBorderStrong,
    shadowColor: COLORS.gold,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  activeTopLine: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 2,
    borderRadius: 2,
    backgroundColor: COLORS.goldLight,
  },
  activeLeftBar: {
    position: 'absolute',
    left: 0,
    top: 14,
    bottom: 14,
    width: 3,
    borderRadius: 2,
    backgroundColor: COLORS.goldLight,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleLg: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleSelected: {
    backgroundColor: COLORS.goldLight,
    borderColor: COLORS.goldBright,
  },
  gridTitle: {
    fontFamily: FONTS.body,
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  gridSubtitle: {
    fontFamily: FONTS.body,
    color: COLORS.textMuted,
    fontSize: 10.5,
    fontWeight: '600',
  },
  subtitleSelected: {
    color: COLORS.goldBright,
  },
  info: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: FONTS.display,
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  titleSelected: {
    color: COLORS.goldBright,
  },
  rowSubtitle: {
    fontFamily: FONTS.body,
    color: COLORS.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  examples: {
    fontFamily: FONTS.body,
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: COLORS.goldLight,
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
});
