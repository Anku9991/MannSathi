import React from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, touchTarget } from '@/theme/tokens';
import { decorative } from '@/utils/a11y';
import { feedback } from '@/utils/feedback';
import { AppText } from './AppText';
import { Icon, type IconName } from './icons/Icon';
import { PressableScale } from './PressableScale';

interface ToggleProps {
  icon?: IconName;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

export function ToggleRow({ icon, label, hint, value, onChange }: ToggleProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      haptic="none"
      pressedScale={0.99}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => {
        feedback.tap();
        onChange(!value);
      }}
      style={styles.row}
    >
      {icon && <Icon name={icon} color={colors.primary} />}
      <View style={styles.text}>
        <AppText variant="bodyStrong">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        ) : null}
      </View>
      {/* The whole row is the switch for assistive tech; the visual switch is hidden from it. */}
      <View pointerEvents="none" {...decorative}>
        {Platform.OS === 'web' ? (
          // react-native-web's Switch is a focusable <input>, which would nest inside the row.
          <View style={[styles.track, { backgroundColor: value ? colors.primary : colors.border }]}>
            <View style={[styles.thumb, { backgroundColor: colors.surface }, value && styles.thumbOn]} />
          </View>
        ) : (
          <Switch
            value={value}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.surface}
            ios_backgroundColor={colors.border}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        )}
      </View>
    </PressableScale>
  );
}

interface LinkProps {
  icon?: IconName;
  label: string;
  value?: string;
  onPress: () => void;
  tone?: 'default' | 'care';
}

export function LinkRow({ icon, label, value, onPress, tone = 'default' }: LinkProps) {
  const { colors } = useTheme();
  const c = tone === 'care' ? colors.care : colors.primary;
  return (
    <PressableScale
      pressedScale={0.99}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={styles.row}
    >
      {icon && <Icon name={icon} color={c} />}
      <View style={styles.text}>
        <AppText variant="bodyStrong" color={tone === 'care' ? 'care' : 'text'}>
          {label}
        </AppText>
        {value ? (
          <AppText variant="caption" color="textMuted">
            {value}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevronRight" color={colors.textMuted} size={20} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  track: { width: 46, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  thumb: { width: 22, height: 22, borderRadius: 11 },
  thumbOn: { alignSelf: 'flex-end' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget + 12,
    paddingVertical: spacing.xs,
  },
  text: { flex: 1, gap: 2 },
});
