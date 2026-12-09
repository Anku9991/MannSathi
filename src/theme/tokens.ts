/**
 * MannSaathi design tokens.
 * Every colour, size and duration used in the UI comes from here.
 * Text/background pairs were checked for WCAG AA (4.5:1) — see __tests__/contrast.test.ts.
 */

export const palette = {
  teal: '#1F6F6B',
  coral: '#C4553A',
  background: '#F5F8F8',
  text: '#1E2A32',
  muted: '#5A6B73',
  mint: '#DDEEEC',
  coralTint: '#FDEDE8',
  white: '#FFFFFF',
} as const;

export type ColorScheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  primaryTint: string;
  /** Primary-coloured text that sits on primaryTint */
  onPrimaryTint: string;
  care: string;
  onCare: string;
  careTint: string;
  onCareTint: string;
  border: string;
  shadow: string;
  /** Mood face fill colours, index 0 = very low … 4 = great */
  mood: readonly [string, string, string, string, string];
  chartGrid: string;
  /** Main data series (mood line, calm columns) */
  chartSeries: string;
  /** Sequential sleep ramp poor → okay → good (validated with the dataviz palette checker) */
  sleepRamp: readonly [string, string, string];
  overlay: string;
}

export const lightColors: ThemeColors = {
  background: palette.background,
  surface: palette.white,
  surfaceAlt: '#EBF2F2',
  text: palette.text,
  textMuted: palette.muted,
  primary: palette.teal,
  onPrimary: palette.white,
  primaryTint: palette.mint,
  onPrimaryTint: '#17524F',
  // Brand coral #C4553A is 4.46:1 on white, just under AA. For text and filled buttons we use
  // a hair-deeper shade (#BD5035, 4.81:1) that looks identical; palette.coral stays for decoration.
  care: '#BD5035',
  onCare: palette.white,
  careTint: palette.coralTint,
  onCareTint: '#9E3F28',
  border: '#D9E3E3',
  shadow: '#0E3B39',
  mood: ['#F3C9BD', '#F6DCC4', '#E9EEDB', '#CDE7E2', '#A9DAD3'],
  chartGrid: '#E1EAEA',
  chartSeries: palette.teal,
  sleepRamp: ['#A9DAD3', '#5BA8A1', '#1F6F6B'],
  overlay: 'rgba(14, 27, 31, 0.45)',
};

export const darkColors: ThemeColors = {
  background: '#0F1B1F',
  surface: '#16252A',
  surfaceAlt: '#1D3036',
  text: '#E8F1F1',
  textMuted: '#A5B7BD',
  primary: '#6CC3BC',
  onPrimary: '#0B1A1D',
  primaryTint: '#1C3A38',
  onPrimaryTint: '#9BDCD5',
  care: '#F0907A',
  onCare: '#1F0D08',
  careTint: '#3A2420',
  onCareTint: '#F6B4A3',
  border: '#27393F',
  shadow: '#000000',
  mood: ['#7A4638', '#7A5C3E', '#55603F', '#2F5C57', '#2E6C63'],
  chartGrid: '#233439',
  chartSeries: '#6CC3BC',
  sleepRamp: ['#2E6A65', '#4FA59E', '#9BDCD5'],
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 12,
  md: 16,
  card: 22,
  lg: 24,
  pill: 999,
} as const;

/** Minimum touch target (Apple HIG / Material): 44pt */
export const touchTarget = 44;

export const motion = {
  fast: 200,
  base: 250,
  slow: 300,
} as const;

export const fontFamilies = {
  latin: {
    regular: 'PlusJakartaSans_400Regular',
    medium: 'PlusJakartaSans_500Medium',
    semibold: 'PlusJakartaSans_600SemiBold',
    bold: 'PlusJakartaSans_700Bold',
  },
  /** Plus Jakarta Sans has no Devanagari glyphs, so Hindi uses Noto Sans Devanagari (which also covers Latin). */
  devanagari: {
    regular: 'NotoSansDevanagari_400Regular',
    medium: 'NotoSansDevanagari_500Medium',
    semibold: 'NotoSansDevanagari_600SemiBold',
    bold: 'NotoSansDevanagari_700Bold',
  },
} as const;

export type FontWeightKey = keyof typeof fontFamilies.latin;

export const typeScale = {
  display: { size: 30, lineHeight: 38, weight: 'bold' },
  title: { size: 24, lineHeight: 32, weight: 'bold' },
  heading: { size: 19, lineHeight: 26, weight: 'semibold' },
  body: { size: 16, lineHeight: 24, weight: 'regular' },
  bodyStrong: { size: 16, lineHeight: 24, weight: 'semibold' },
  label: { size: 14, lineHeight: 20, weight: 'medium' },
  caption: { size: 13, lineHeight: 18, weight: 'regular' },
} as const satisfies Record<string, { size: number; lineHeight: number; weight: FontWeightKey }>;

export type TypeVariant = keyof typeof typeScale;

/** Cap system font scaling so layouts stay usable while still honouring large text settings. */
export const maxFontScale = 2;

export const shadows = (color: string, scheme: ColorScheme) => ({
  card: {
    shadowColor: color,
    shadowOpacity: scheme === 'light' ? 0.08 : 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  soft: {
    shadowColor: color,
    shadowOpacity: scheme === 'light' ? 0.05 : 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
});
