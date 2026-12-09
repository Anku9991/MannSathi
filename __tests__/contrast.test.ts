import { darkColors, lightColors, type ThemeColors } from '@/theme/tokens';

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

const pairs = (c: ThemeColors): [string, string, string][] => [
  ['text/background', c.text, c.background],
  ['text/surface', c.text, c.surface],
  ['text/surfaceAlt', c.text, c.surfaceAlt],
  ['muted/background', c.textMuted, c.background],
  ['muted/surface', c.textMuted, c.surface],
  ['muted/surfaceAlt', c.textMuted, c.surfaceAlt],
  ['onPrimary/primary', c.onPrimary, c.primary],
  ['primary/surface', c.primary, c.surface],
  ['primary/background', c.primary, c.background],
  ['onPrimaryTint/primaryTint', c.onPrimaryTint, c.primaryTint],
  ['onCare/care', c.onCare, c.care],
  ['care/surface', c.care, c.surface],
  ['onCareTint/careTint', c.onCareTint, c.careTint],
  ['text/primaryTint', c.text, c.primaryTint],
  ['text/careTint', c.text, c.careTint],
];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s theme contrast', (_name, colors) => {
  it.each(pairs(colors))('%s ≥ 4.5:1', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
