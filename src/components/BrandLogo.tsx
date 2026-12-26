import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../theme/theme';

const LOGO_SOURCE = require('../../assets/dynamo-logo.png');

interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
  size?: number;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  subtitle = 'DOORSTEP CAR STUDIO',
  size,
}) => {
  const imgSize = size ?? (compact ? 36 : 66);

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <View
        style={[
          styles.outerGlow,
          {
            width: imgSize + 6,
            height: imgSize + 6,
            borderRadius: (imgSize + 6) / 2,
          },
        ]}
      >
        <View
          style={[
            styles.ring,
            {
              width: imgSize + 2,
              height: imgSize + 2,
              borderRadius: (imgSize + 2) / 2,
            },
          ]}
        >
          <Image
            source={LOGO_SOURCE}
            resizeMode="cover"
            style={{
              width: imgSize,
              height: imgSize,
              borderRadius: imgSize / 2,
            }}
          />
        </View>
      </View>
      <View style={styles.textWrap}>
        <Text
          style={[styles.title, compact && styles.titleCompact]}
          numberOfLines={1}
        >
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
    gap: 13,
  },
  rowCompact: {
    gap: 8,
    flexShrink: 1,
  },
  outerGlow: {
    borderWidth: 1,
    borderColor: 'rgba(244, 218, 132, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.gold,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  ring: {
    borderWidth: 1.2,
    borderColor: COLORS.gold,
    backgroundColor: '#040404',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textWrap: {
    flexShrink: 1,
  },
  title: {
    fontFamily: FONTS.display,
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 2.1,
  },
  titleCompact: {
    fontSize: 12.5,
    letterSpacing: 1.1,
  },
  titleGold: {
    color: COLORS.goldLight,
  },
  subtitle: {
    fontFamily: FONTS.body,
    color: COLORS.textMuted,
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 2.6,
    marginTop: 3,
  },
});
