export const COLORS = {
  // Core obsidian & charcoal surfaces
  bg: '#0A0A0A',
  bgElevated: '#121212',
  card: '#181818',
  cardSoft: '#1F1E1A',
  inputBg: '#141414',

  // Metallic gold palette
  gold: '#D4AF37',
  goldLight: '#F3D77A',
  goldBright: '#F8E39A',
  goldDeep: '#9B7A1E',
  goldMuted: 'rgba(212, 175, 55, 0.14)',
  goldBorder: 'rgba(212, 175, 55, 0.28)',
  goldBorderStrong: 'rgba(212, 175, 55, 0.65)',

  // Typography
  text: '#F7F5EE',
  textSecondary: '#B0AC9E',
  textMuted: '#767267',
  textOnGold: '#0B0B0B',

  // Hairlines & borders
  border: '#262522',
  borderLight: '#33312B',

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
  overlay: 'rgba(0, 0, 0, 0.72)',
} as const;

export const GRADIENTS = {
  gold: ['#F3D77A', '#D4AF37', '#A88420'] as const,
  goldSoft: ['rgba(212, 175, 55, 0.22)', 'rgba(212, 175, 55, 0.04)'] as const,
  hero: ['#1D1910', '#111111', '#0A0A0A'] as const,
  cardDark: ['#1D1C18', '#141414'] as const,
  adminHero: ['#18130B', '#0F0F0F', '#0A0A0A'] as const,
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
