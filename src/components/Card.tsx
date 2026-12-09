import React from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { PressableScale } from './PressableScale';

type Tone = 'surface' | 'primary' | 'primaryTint' | 'care' | 'careTint' | 'surfaceAlt';

interface Props extends ViewProps {
  tone?: Tone;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  elevated?: boolean;
}

export function Card({ tone = 'surface', onPress, style, padded = true, elevated = true, children, ...rest }: Props) {
  const { colors, shadow } = useTheme();
  const bg = {
    surface: colors.surface,
    surfaceAlt: colors.surfaceAlt,
    primary: colors.primary,
    primaryTint: colors.primaryTint,
    care: colors.care,
    careTint: colors.careTint,
  }[tone];
  const cardStyle: StyleProp<ViewStyle> = [
    {
      backgroundColor: bg,
      borderRadius: radius.card,
      padding: padded ? spacing.lg : 0,
    },
    elevated && tone === 'surface' ? shadow.card : null,
    style,
  ];
  if (onPress) {
    return (
      <PressableScale onPress={onPress} style={cardStyle} pressedScale={0.98} {...rest}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}
