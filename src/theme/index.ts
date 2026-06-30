/**
 * SIGNAL design tokens — noir detective aesthetic.
 * Dark base (#0A0A0F) with a single warm orange accent (#FF6B35).
 */

export const colors = {
  // Noir surfaces
  bg: '#0A0A0F',
  surface: '#141419',
  surfaceAlt: '#1F1F24',
  surfaceHigh: '#2A2A30',
  border: '#26262E',

  // Accent (burnt orange)
  accent: '#FF6B35',
  accentDim: '#B84A22',
  accentSoft: 'rgba(255, 107, 53, 0.12)',

  // Case-file paper (manila folder)
  paper: '#D4C9A8',
  paperBorder: '#C2B694',
  ink: '#2B2B2B',

  // Evidence stamps
  stampRed: '#DC2626',
  stampYellow: '#EAB308',
  stampBlue: '#3B82F6',

  // Text
  text: '#F2F2F5',
  textMuted: '#9A9AA4',
  textFaint: '#5E5E68',

  // Status
  danger: '#DC2626',
  success: '#3DD68C',
  warning: '#EAB308',
  info: '#3B82F6',

  // Misc
  overlay: 'rgba(0, 0, 0, 0.6)',
} as const;

/** Custom font families (loaded in the root layout via expo-font). */
export const fonts = {
  display: 'Oswald_700Bold', // condensed, uppercase titles
  displayMed: 'Oswald_500Medium',
  mono: 'CourierPrime_400Regular', // typewriter labels/body
  monoBold: 'CourierPrime_700Bold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const font = {
  // Sizes
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  xxxl: 36,

  // Weights (system font for now; custom fonts arrive in a later phase)
  weightRegular: '400' as const,
  weightMedium: '500' as const,
  weightSemibold: '600' as const,
  weightBold: '700' as const,
};

export const theme = { colors, spacing, radius, font, fonts };
export default theme;
