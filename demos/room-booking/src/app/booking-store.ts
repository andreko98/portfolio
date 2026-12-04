import { Injectable, inject, signal } from '@angular/core';

import {
  Booking,
  bookingsConflict,
  canCancel,
  fitsSchedule,
  withoutConflicts,
} from './domain/booking';
import { RoomId, isRoomId, roomCapacity } from './domain/rooms';
import {
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
  addDays,
  startOfWeek,
  toLocalISO,
} from './domain/time';
import { Lang, TranslationService } from './i18n';

export const STORAGE_KEY = 'room-booking:v1:bookings';
const NOW_REFRESH_MS = 60000;
const MS_PER_MINUTE = 60_000;

@Injectable({ providedIn: 'root' })
export class BookingStore {
  private readonly i18n = inject(TranslationService);
  readonly bookings = signal<Booking[]>([]);
  readonly storageBlocked = signal(false);
  readonly now = signal<Date>(new Date());

  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    this.reloadFromStorage();
  };

  constructor() {
    this.reloadFromStorage(true);
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.onStorage);
      this.timer = setInterval(() => this.refreshNow(), NOW_REFRESH_MS);
    }
  }

  refreshNow(): void {
    this.now.set(new Date());
  }

  /** Re-read persisted bookings (multi-tab). */
  reloadFromStorage(initial = false): void {
    const loaded = this.load();
    // Storage blocked on the first load: still show the sample data, kept in memory only.
    const bookings =
      initial && loaded.blocked && loaded.bookings.length === 0
        ? buildSample(new Date(), this.i18n.lang())
        : loaded.bookings;
    this.bookings.set(bookings);
    this.storageBlocked.set(loaded.blocked);
    if (initial && loaded.seeded) {
      this.persist(loaded.bookings);
    }
  }

  /** Current bookings re-read from storage for conflict rechecks. */
  currentStored(): Booking[] {
    const raw = this.readRaw();
    if (raw === null) return this.bookings();
    return parseBookings(raw);
  }

  add(booking: Omit<Booking, 'id'>): Booking {
    const created: Booking = { ...booking, id: newId() };
    const next = [...this.currentStored(), created];
    this.bookings.set(next);
    this.persist(next);
    return created;
  }

  canCancel(id: string): boolean {
    const booking = this.bookings().find((b) => b.id === id);
    return booking ? canCancel(booking, this.now()) : false;
  }

  /** Cancel future booking; returns removed booking for Undo. */
  cancel(id: string): Booking | null {
    this.refreshNow();
    const booking = this.currentStored().find((b) => b.id === id);
    if (!booking || !canCancel(booking, this.now())) return null;
    const next = this.currentStored().filter((b) => b.id !== id);
    this.bookings.set(next);
    this.persist(next);
    return booking;
  }

  /** Undo a cancellation; refused (returns false) if the slot was taken in the meantime. */
  restore(booking: Booking): boolean {
    const others = this.currentStored().filter((b) => b.id !== booking.id);
    if (others.some((other) => bookingsConflict(other, booking))) return false;
    const next = [...others, booking];
    this.bookings.set(next);
    this.persist(next);
    return true;
  }

  /** Restore fictional sample data (replaces everything). */
  restoreSample(now = new Date()): void {
    const sample = buildSample(now, this.i18n.lang());
    this.bookings.set(sample);
    this.persist(sample);
    this.refreshNow();
  }

  /** Whether today is weekend and the app opens on next Monday. */
  weekendNotice(now = new Date()): boolean {
    const day = now.getDay();
    return day === 0 || day === 6;
  }

  destroy(): void {
    if (this.timer) clearInterval(this.timer);
    if (typeof window !== 'undefined') window.removeEventListener('storage', this.onStorage);
  }

  // ---------------- persistence ----------------

  private readRaw(): string | null {
    try {
      return typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEY);
    } catch {
      this.storageBlocked.set(true);
      return null;
    }
  }

  private load(): { bookings: Booking[]; blocked: boolean; seeded: boolean } {
    let blocked = false;
    let raw: string | null = null;
    try {
      raw = typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEY);
    } catch {
      blocked = true;
    }

    if (blocked) {
      // storage unavailable -> in-memory only + notice
      return { bookings: this.bookings(), blocked: true, seeded: false };
    }
    if (raw === null) {
      // first visit (key absent) -> seed; empty list '[]' stays empty
      const seeded = buildSample(new Date(), this.i18n.lang());
      return { bookings: seeded, blocked: false, seeded: true };
    }
    return { bookings: parseBookings(raw), blocked: false, seeded: false };
  }

  private persist(bookings: Booking[]): void {
    try {
      if (typeof window !== 'undefined')
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
      this.storageBlocked.set(false);
    } catch {
      this.storageBlocked.set(true); // storage blocked -> in-memory only
    }
  }
}

/** Validate a single booking; discard only the invalid. */
export function parseBookings(raw: string): Booking[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: Booking[] = [];
  for (const item of data) {
    const booking = coerceBooking(item);
    if (booking && fitsSchedule(booking)) out.push(booking);
  }
  return withoutConflicts(out);
}

function coerceBooking(item: unknown): Booking | null {
  if (typeof item !== 'object' || item === null) return null;
  const record = item as Record<string, unknown>;
  if (typeof record['id'] !== 'string' || record['id'].length === 0) return null;
  const roomId: string = record['roomId'] as string;
  if (typeof record['roomId'] !== 'string' || !isRoomId(roomId)) return null;
  if (typeof record['title'] !== 'string' || record['title'].trim().length === 0) return null;
  if (typeof record['owner'] !== 'string' || record['owner'].trim().length === 0) return null;
  if (typeof record['start'] !== 'string' || typeof record['end'] !== 'string') return null;
  const start = Date.parse(record['start']);
  const end = Date.parse(record['end']);
  if (Number.isNaN(start) || Number.isNaN(end) || !(start < end)) return null;
  // duration min 30 / max 4h
  const minutes = Math.round((end - start) / 60000);
  if (minutes < MIN_DURATION_MIN || minutes > MAX_DURATION_MIN) return null;
  if (typeof record['participants'] !== 'number' || !Number.isFinite(record['participants']))
    return null;
  const participants = Math.floor(record['participants']);
  if (participants < 1 || participants > roomCapacity(roomId)) return null;
  return {
    id: record['id'],
    roomId,
    start: record['start'],
    end: record['end'],
    title: record['title'],
    owner: record['owner'],
    participants,
  };
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback when crypto.randomUUID is unavailable.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function at(
  day: Date,
  hour: number,
  minute: number,
  durationMin: number,
  roomId: RoomId,
  title: string,
  owner: string,
  participants: number,
): Booking {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
  const end = new Date(start.getTime() + durationMin * MS_PER_MINUTE);
  return {
    id: newId(),
    roomId,
    start: toLocalISO(start),
    end: toLocalISO(end),
    title,
    owner,
    participants,
  };
}

/** ~10 fictional bookings relative to the current week; some past, several future, various rooms. */
/** Fictional sample titles, in the visitor's language. */
const SAMPLE_TITLES: Record<Lang, readonly string[]> = {
  pt: [
    'Daily do time',
    '1:1 de acompanhamento',
    'Apresentação para cliente',
    'Revisão de arquitetura',
    'Bloco de foco',
    'Planejamento da sprint',
    'Workshop de onboarding',
    'Retrospectiva',
    'Suporte ao cliente',
    'Comitê de produto',
    'Alinhamento semanal',
    'Entrevista técnica',
    'Demo da sprint',
    'Treinamento interno',
  ],
  en: [
    'Team daily',
    '1:1 check-in',
    'Client presentation',
    'Architecture review',
    'Focus block',
    'Sprint planning',
    'Onboarding workshop',
    'Retrospective',
    'Customer support',
    'Product committee',
    'Weekly sync',
    'Technical interview',
    'Sprint demo',
    'Internal training',
  ],
};

// [dayOffset from Monday, hour, minute, durationMinutes, room, owner, participants]
type SampleRow = readonly [number, number, number, number, RoomId, string, number];
const SAMPLE_ROWS: readonly SampleRow[] = [
  [0, 9, 0, 30, 'aurora', 'Ana', 6],
  [0, 14, 0, 60, 'orion', 'Bruno', 2],
  [1, 10, 30, 90, 'atlas', 'Carla', 18],
  [1, 15, 0, 120, 'aurora', 'Diego', 6],
  [2, 9, 0, 180, 'foco', 'Eva', 1],
  [2, 11, 0, 60, 'orion', 'Felipe', 4],
  [2, 14, 0, 180, 'atlas', 'Gina', 22],
  [3, 10, 0, 60, 'aurora', 'Hugo', 5],
  [3, 13, 30, 90, 'orion', 'Iris', 3],
  [4, 9, 0, 120, 'atlas', 'João', 15],
  // next week, so there is always something upcoming
  [7, 9, 30, 60, 'aurora', 'Karla', 7],
  [8, 14, 0, 60, 'orion', 'Lucas', 2],
  [9, 10, 0, 90, 'atlas', 'Marina', 12],
  [10, 16, 0, 60, 'aurora', 'Nina', 8],
];

function buildSample(now: Date, lang: Lang): Booking[] {
  const day = now.getDay();
  const monday = startOfWeek(now);
  // weekend -> sample on the upcoming week
  const base = day === 0 || day === 6 ? addDays(monday, 7) : monday;
  const titles = SAMPLE_TITLES[lang];
  return SAMPLE_ROWS.map(([offset, hour, minute, duration, roomId, owner, participants], index) =>
    at(
      addDays(base, offset),
      hour,
      minute,
      duration,
      roomId,
      titles[index % titles.length],
      owner,
      participants,
    ),
  );
}
