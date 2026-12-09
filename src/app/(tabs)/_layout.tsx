import React from 'react';
import { Tabs } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/icons/Icon';
import { useTheme } from '@/theme/ThemeProvider';
import { feedback } from '@/utils/feedback';

const makeTabIcon = (name: IconName, active: string, inactive: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Icon name={name} color={focused ? active : inactive} size={24} strokeWidth={focused ? 2.1 : 1.8} />;
  };

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const insets = useSafeAreaInsets();
  const tabIcon = (name: IconName) => makeTabIcon(name, colors.primary, colors.textMuted);
  return (
    <Tabs
      screenListeners={{ tabPress: () => feedback.tap() }}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarAllowFontScaling: true,
        tabBarLabelStyle: { fontFamily: font('semibold'), fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          minHeight: 60 + insets.bottom,
          paddingTop: 6,
        },
        tabBarItemStyle: { minHeight: 48 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: t('tabs.home'), tabBarIcon: tabIcon('home'), tabBarAccessibilityLabel: t('tabs.home') }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: t('tabs.insights'),
          tabBarIcon: tabIcon('insights'),
          tabBarAccessibilityLabel: t('tabs.insights'),
        }}
      />
      <Tabs.Screen
        name="help"
        options={{ title: t('tabs.help'), tabBarIcon: tabIcon('help'), tabBarAccessibilityLabel: t('tabs.help') }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarIcon: tabIcon('settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
        }}
      />
    </Tabs>
  );
}
