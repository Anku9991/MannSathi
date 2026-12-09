import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { maxFontScale, typeScale, type FontWeightKey, type ThemeColors, type TypeVariant } from '@/theme/tokens';

type ColorKey = keyof Pick<
  ThemeColors,
  'text' | 'textMuted' | 'primary' | 'onPrimary' | 'care' | 'onCare' | 'onPrimaryTint' | 'onCareTint'
>;

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  color?: ColorKey;
  weight?: FontWeightKey;
  align?: TextStyle['textAlign'];
}

/** All text in the app. Picks the right font for the current language and honours system text size. */
export function AppText({ variant = 'body', color = 'text', weight, align, style, ...rest }: AppTextProps) {
  const { colors, font } = useTheme();
  const t = typeScale[variant];
  const isHeading = variant === 'display' || variant === 'title' || variant === 'heading';
  const role = rest.accessibilityRole ?? (isHeading ? 'header' : undefined);
  // Screen titles are level 1, card and section headings level 2 (used by web and some screen readers).
  const level = role === 'header' ? (variant === 'display' || variant === 'title' ? 1 : 2) : undefined;
  return (
    <Text
      maxFontSizeMultiplier={maxFontScale}
      accessibilityRole={role}
      aria-level={level}
      {...rest}
      style={[
        {
          fontFamily: font(weight ?? t.weight),
          fontSize: t.size,
          lineHeight: t.lineHeight,
          color: colors[color],
          textAlign: align,
        },
        style,
      ]}
    />
  );
}
