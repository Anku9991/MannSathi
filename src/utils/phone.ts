import { Alert, Linking } from 'react-native';
import i18n from '@/i18n';

export const HELPLINES = {
  teleManas: '14416',
  teleManasTollFree: '18008914416',
  emergency: '112',
} as const;

/** Opens the phone dialer. Falls back to showing the number if calling isn't possible (e.g. tablets). */
export async function callNumber(number: string) {
  const url = `tel:${number}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(i18n.t('support.title'), i18n.t('support.callFailed', { number }));
  }
}
