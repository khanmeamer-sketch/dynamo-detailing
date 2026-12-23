import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/theme';

const LOGO_SOURCE = require('../../assets/dynamo-logo.png');

interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
  size?: number;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  subtitle = 'DOORSTEP CAR DETAILING',
  size,
}) => {
  const imgSize = size ?? (compact ? 40 : 62);

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <View
        style={[
          styles.ring,
          {
            width: imgSize + 4,
            height: imgSize + 4,
            borderRadius: (imgSize + 4) / 2,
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
    gap: 9,
  },
  ring: {
    borderWidth: 1.5,
    borderColor: COLORS.goldBorderStrong,
    backgroundColor: '#050505',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
