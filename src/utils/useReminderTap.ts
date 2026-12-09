/** Tapping a reminder notification opens the check-in. */
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useSettings } from '@/store/settings';

export function useReminderTap(ready: boolean) {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || !response) return;
    const url = response.notification.request.content.data?.url;
    if (url === '/checkin' && useSettings.getState().hasOnboarded) {
      router.push('/checkin');
      Notifications.clearLastNotificationResponse();
    }
  }, [ready, response]);
}
