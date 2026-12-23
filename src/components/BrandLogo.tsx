import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, GRADIENTS } from '../theme/theme';

interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  subtitle = 'DOORSTEP CAR DETAILING',
}) => {
  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <LinearGradient
        colors={GRADIENTS.gold}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.emblem, compact && styles.emblemCompact]}
      >
        <View style={[styles.emblemInner, compact && styles.emblemInnerCompact]}>
          <MaterialCommunityIcons
            name="shield-star"
            size={compact ? 18 : 26}
            color={COLORS.goldLight}
          />
        </View>
      </LinearGradient>
      <View style={styles.textWrap}>
        <Text style={[styles.title, compact && styles.titleCompact]}>
          DYNAMO <Text style={styles.titleGold}>DETAILING</Text>
        </Text>
        {!compact && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowCompact: {
    gap: 8,
  },
  emblem: {
    width: 48,
    height: 48,
    borderRadius: 14,
    padding: 1.5,
  },
  emblemCompact: {
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  emblemInner: {
    flex: 1,
    borderRadius: 12.5,
    backgroundColor: '#10100E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemInnerCompact: {
    borderRadius: 8.5,
  },
  textWrap: {
    flexShrink: 1,
  },
  title: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  titleCompact: {
    fontSize: 15,
    letterSpacing: 1.2,
  },
  titleGold: {
    color: COLORS.gold,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginTop: 2,
  },
});
