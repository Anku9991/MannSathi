const pad = (n: number) => String(n).padStart(2, '0');

/** 12-hour time like "8:30 pm" / "8:30 PM"; Hindi uses सुबह/दोपहर/शाम/रात. */
export function formatTime(hour: number, minute: number, lang: string): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  if (lang === 'hi') {
    const part = hour < 4 ? 'रात' : hour < 12 ? 'सुबह' : hour < 16 ? 'दोपहर' : hour < 20 ? 'शाम' : 'रात';
    return `${part} ${h12}:${pad(minute)}`;
  }
  return `${h12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Local calendar day key, e.g. "2026-12-07". */
export function dayKey(d: Date | number): string {
  const date = typeof d === 'number' ? new Date(d) : d;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export type DayPart = 'morning' | 'afternoon' | 'evening';
export function dayPart(hour: number): DayPart {
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}
