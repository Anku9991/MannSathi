/**
 * Daily check-in reminder, scheduled locally on the phone (no server, no push token).
 * Kept as a rolling two-week plan of one-off notifications so a day you've already
 * checked in is skipped (see logic/reminderPlan.ts and utils/reminderSync.ts).
 * The text is deliberately neutral, since it can appear on the lock screen.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import i18n from '@/i18n';
import { reminderDates } from '@/logic/reminderPlan';

const CHANNEL_ID = 'daily-checkin';
const REMINDER_TAG = 'ms-daily-reminder';

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function cancelReminder(): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => n.content.data?.tag === REMINDER_TAG)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export async function notificationPermission(): Promise<NotificationPermission> {
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'undetermined';
  }
}

/**
 * Schedules the reminder for the next two weeks at hour:minute (see logic/reminderPlan.ts),
 * leaving out today if the person already checked in. Returns false without permission.
 * `ask: false` never shows the system prompt (used for silent background re-planning).
 */
export async function scheduleReminders(
  hour: number,
  minute: number,
  checkedInToday: boolean,
  { ask = true }: { ask?: boolean } = {},
): Promise<boolean> {
  const ok = ask ? await ensurePermission() : (await notificationPermission()) === 'granted';
  if (!ok) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: i18n.t('reminder.channelName'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await cancelReminder();
  const content = {
    title: i18n.t('reminder.title'),
    body: i18n.t('reminder.body'),
    data: { tag: REMINDER_TAG, url: '/checkin' },
  };
  for (const date of reminderDates(hour, minute, new Date(), checkedInToday)) {
    await Notifications.scheduleNotificationAsync({
      content,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    });
  }
  return true;
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  await Notifications.dismissAllNotificationsAsync().catch(() => undefined);
}
