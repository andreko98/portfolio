// Pure date/time helpers. Local timezone; ISO strings. No Angular.

export const BUSINESS_START_MIN = 8 * 60; // 08:00
export const BUSINESS_END_MIN = 19 * 60; // 19:00
export const SLOT_MINUTES = 30;
export const MIN_DURATION_MIN = 30;
export const MAX_DURATION_MIN = 4 * 60;
export const WEEK_DAYS = 5; // Mon–Fri
export const DAY_MINUTES = BUSINESS_END_MIN - BUSINESS_START_MIN; // 11 h
export const WEEK_MINUTES = WEEK_DAYS * DAY_MINUTES;

export const SLOTS_PER_DAY = DAY_MINUTES / SLOT_MINUTES;
export const TITLE_MIN = 3;
export const TITLE_MAX = 80;
export const OWNER_MIN = 2;
export const OWNER_MAX = 60;
export const PARTICIPANTS_MIN = 1;

/** Minutes since local midnight. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function isAligned(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes % SLOT_MINUTES === 0;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** `YYYY-MM-DD` in local time. */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Local `YYYY-MM-DDTHH:mm`. */
export function toLocalISO(date: Date): string {
  return `${toISODate(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function fromISODate(isoDate: string, hours = 0, minutes = 0): Date {
  const [y, m, d] = isoDate.split('-').map((p) => Number.parseInt(p, 10));
  return new Date(y, (m ?? 1) - 1, d ?? 1, hours, minutes, 0, 0);
}

export function parseLocalISO(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi] = match;
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), 0, 0);
  if (
    date.getFullYear() !== Number(y) ||
    date.getMonth() !== Number(mo) - 1 ||
    date.getDate() !== Number(d) ||
    date.getHours() !== Number(h) ||
    date.getMinutes() !== Number(mi)
  ) {
    return null;
  }
  return date;
}

export function parseTimeHM(hm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatHM(minutes: number): string {
  return `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(date: Date, now: Date): boolean {
  return isSameDay(date, now);
}

/** Monday 00:00 local of the week containing `date`. */
export function startOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun..6=Sat
  const diff = (day + 6) % 7; // back to Monday
  copy.setDate(copy.getDate() - diff);
  return copy;
}

/** Seg–sex (5 days) starting at week start. */
export function weekDays(weekStart: Date): Date[] {
  const days: Date[] = [];
  for (let i = 0; i < WEEK_DAYS; i += 1) days.push(addDays(weekStart, i));
  return days;
}

export function isBusinessDay(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

/** 30-min slot starts within business hours. */
export function slotStarts(): number[] {
  const starts: number[] = [];
  for (let m = BUSINESS_START_MIN; m < BUSINESS_END_MIN; m += SLOT_MINUTES) starts.push(m);
  return starts;
}
