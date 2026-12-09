import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { feedback } from '@/utils/feedback';
import { motion } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed (default 0.97) */
  pressedScale?: number;
  haptic?: 'tap' | 'light' | 'none';
}

/** A pressable with a gentle press-in scale and a subtle haptic. */
export function PressableScale({
  style,
  pressedScale = 0.97,
  haptic = 'tap',
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  // Mirror accessibilityState into aria-* props so checked/selected state also reaches the web
  // preview's DOM (React Native supports both; aria-* is the newer form).
  const st = rest.accessibilityState;
  const aria = st
    ? {
        'aria-checked': st.checked,
        // radios/checkboxes/switches use aria-checked only
        'aria-selected': st.checked === undefined ? st.selected : undefined,
        'aria-disabled': st.disabled,
        'aria-busy': st.busy,
      }
    : {};
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ease = Easing.out(Easing.cubic);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...aria}
      {...rest}
      onPressIn={(e) => {
        scale.value = withTiming(pressedScale, { duration: motion.fast, easing: ease });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withTiming(1, { duration: motion.base, easing: ease });
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic !== 'none') feedback[haptic]();
        onPress?.(e);
      }}
      style={[style, animated]}
    />
  );
}
