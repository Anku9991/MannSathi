import type { TFunction } from 'i18next';

export const parseDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};

/** "Mon 7 Dec" / "सोम 7 दिस॰" */
export function shortDate(day: string, t: TFunction) {
  const d = parseDay(day);
  return `${t(`weekdaysShort.${d.getDay()}`)} ${d.getDate()} ${t(`monthsShort.${d.getMonth()}`)}`;
}

/** "7 Dec" */
export function dayMonth(day: string, t: TFunction) {
  const d = parseDay(day);
  return `${d.getDate()} ${t(`monthsShort.${d.getMonth()}`)}`;
}
