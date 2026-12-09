import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from '@/store/settings';
import {
  darkColors,
  fontFamilies,
  lightColors,
  shadows,
  type ColorScheme,
  type FontWeightKey,
  type ThemeColors,
} from './tokens';

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  shadow: ReturnType<typeof shadows>;
  font: (weight: FontWeightKey) => string;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const pref = useSettings((s) => s.theme);
  const language = useSettings((s) => s.language);
  const scheme: ColorScheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;

  const value = useMemo<Theme>(() => {
    const colors = scheme === 'dark' ? darkColors : lightColors;
    const families = language === 'hi' ? fontFamilies.devanagari : fontFamilies.latin;
    return {
      scheme,
      colors,
      shadow: shadows(colors.shadow, scheme),
      font: (w) => families[w],
    };
  }, [scheme, language]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
