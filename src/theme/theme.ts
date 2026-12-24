export const COLORS = {
  // Core obsidian & charcoal surfaces
  bg: '#070707',
  bgElevated: '#0F0E0B',
  card: '#141310',
  cardSoft: '#1B1914',
  inputBg: '#11100D',

  // Metallic champagne gold palette
  gold: '#D4AF37',
  goldLight: '#F4DA84',
  goldBright: '#FAE8AE',
  goldDeep: '#967418',
  goldMuted: 'rgba(212, 175, 55, 0.13)',
  goldBorder: 'rgba(212, 175, 55, 0.26)',
  goldBorderStrong: 'rgba(232, 198, 92, 0.62)',

  // Typography
  text: '#FAF7F0',
  textSecondary: '#B5B0A1',
  textMuted: '#787366',
  textOnGold: '#090806',

  // Hairlines & borders
  border: '#24221D',
  borderLight: '#343129',

  // Semantic colors
  success: '#34C759',
  successBg: 'rgba(52, 199, 89, 0.14)',
  warning: '#F0B429',
  warningBg: 'rgba(240, 180, 41, 0.14)',
  info: '#54A0FF',
  infoBg: 'rgba(84, 160, 255, 0.14)',
  danger: '#FF5A5F',
  dangerBg: 'rgba(255, 90, 95, 0.14)',
  neutral: '#8E8E93',
  neutralBg: 'rgba(142, 142, 147, 0.16)',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.78)',
} as const;

import { Platform } from 'react-native';

export const FONTS = {
  display: Platform.select({ web: '"Cinzel", Georgia, serif', ios: 'Georgia', android: 'serif', default: 'serif' }),
  body: Platform.select({ web: '"Montserrat", system-ui, -apple-system, sans-serif', default: undefined }),
} as const;

export const GRADIENTS = {
  gold: ['#FAE8AE', '#D4AF37', '#9F7B1A'] as const,
  goldSoft: ['rgba(212, 175, 55, 0.24)', 'rgba(212, 175, 55, 0.05)'] as const,
  hero: ['#18140B', '#0D0C09', '#070707'] as const,
  cardDark: ['#1A1813', '#11100D'] as const,
  adminHero: ['#161209', '#0C0B08', '#070707'] as const,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const STATUS_COLORS = {
  Pending: { text: COLORS.warning, bg: COLORS.warningBg, border: 'rgba(240, 180, 41, 0.35)' },
  Accepted: { text: COLORS.info, bg: COLORS.infoBg, border: 'rgba(84, 160, 255, 0.35)' },
  'In Progress': { text: COLORS.goldLight, bg: COLORS.goldMuted, border: COLORS.goldBorderStrong },
  Completed: { text: COLORS.success, bg: COLORS.successBg, border: 'rgba(52, 199, 89, 0.35)' },
  Rejected: { text: COLORS.danger, bg: COLORS.dangerBg, border: 'rgba(255, 90, 95, 0.35)' },
  Cancelled: { text: COLORS.neutral, bg: COLORS.neutralBg, border: 'rgba(142, 142, 147, 0.35)' },
} as const;

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}
