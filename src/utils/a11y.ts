import { Platform } from 'react-native';

/** Props that hide purely decorative graphics from screen readers. */
export const decorative =
  Platform.OS === 'web'
    ? ({ 'aria-hidden': true } as const)
    : ({ accessible: false, importantForAccessibility: 'no-hide-descendants' } as const);
