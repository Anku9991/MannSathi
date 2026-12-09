/**
 * Keeps the reminder plan up to date: re-plans when the app comes to the foreground, after
 * a check-in is saved, and when the language or reminder setting changes. Never shows a
 * permission prompt by itself.
 */
import { AppState } from 'react-native';
import { selectToday, useCheckins } from '@/store/checkins';
import { useSettings } from '@/store/settings';
import { cancelReminder, scheduleReminders } from './reminders';

let queue: Promise<unknown> = Promise.resolve();

export function syncReminders(): Promise<unknown> {
  queue = queue
    .catch(() => undefined)
    .then(async () => {
      const { reminder } = useSettings.getState();
      if (!reminder.enabled) return cancelReminder();
      const checkedIn = !!selectToday(useCheckins.getState());
      return scheduleReminders(reminder.hour, reminder.minute, checkedIn, { ask: false });
    })
    .catch(() => undefined);
  return queue;
}

let started = false;

/** Call once, after settings and history have loaded. Returns an unsubscribe function. */
export function startReminderSync(): () => void {
  if (started) return () => undefined;
  started = true;
  void syncReminders();
  const app = AppState.addEventListener('change', (s) => s === 'active' && void syncReminders());
  const offCheckins = useCheckins.subscribe((s, prev) => {
    if (s.items.length !== prev.items.length) void syncReminders();
  });
  const offLang = useSettings.subscribe((s, prev) => {
    if (s.language !== prev.language) void syncReminders();
  });
  return () => {
    started = false;
    app.remove();
    offCheckins();
    offLang();
  };
}
