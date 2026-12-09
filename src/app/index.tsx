import { Redirect } from 'expo-router';
import { useSettings } from '@/store/settings';

export default function Index() {
  const kioskMode = useSettings((s) => s.kioskMode);
  const hasOnboarded = useSettings((s) => s.hasOnboarded);
  if (kioskMode) return <Redirect href="/kiosk" />;
  return <Redirect href={hasOnboarded ? '/home' : '/onboarding'} />;
}
