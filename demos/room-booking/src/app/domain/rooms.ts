// Fixed fictional rooms.

export type RoomId = 'aurora' | 'orion' | 'atlas' | 'foco';

export interface Room {
  readonly id: RoomId;
  readonly nameKey: string; // i18n key
  readonly capacity: number;
  readonly resourceKeys: readonly string[]; // i18n keys
  readonly accent: string; // CSS color
  readonly namePt: string;
  readonly nameEn: string;
}

export const ROOMS: readonly Room[] = Object.freeze([
  Object.freeze({
    id: 'aurora',
    nameKey: 'room.aurora',
    capacity: 8,
    resourceKeys: Object.freeze(['resource.tv', 'resource.videoconf']),
    accent: '#38bdf8',
    namePt: 'Sala Aurora',
    nameEn: 'Aurora Room',
  }),
  Object.freeze({
    id: 'orion',
    nameKey: 'room.orion',
    capacity: 4,
    resourceKeys: Object.freeze(['resource.whiteboard']),
    accent: '#a78bfa',
    namePt: 'Sala Órion',
    nameEn: 'Orion Room',
  }),
  Object.freeze({
    id: 'atlas',
    nameKey: 'room.atlas',
    capacity: 30,
    resourceKeys: Object.freeze(['resource.projector', 'resource.microphone']),
    accent: '#34d399',
    namePt: 'Auditório Atlas',
    nameEn: 'Atlas Auditorium',
  }),
  Object.freeze({
    id: 'foco',
    nameKey: 'room.foco',
    capacity: 2,
    resourceKeys: Object.freeze([]),
    accent: '#fbbf24',
    namePt: 'Sala Foco',
    nameEn: 'Focus Room',
  }),
]);

export const ROOM_IDS: readonly RoomId[] = Object.freeze(ROOMS.map((r) => r.id));

export function findRoom(id: string): Room | undefined {
  return ROOMS.find((room) => room.id === id);
}

export function isRoomId(id: string): id is RoomId {
  return ROOM_IDS.includes(id as RoomId);
}

export function roomCapacity(id: RoomId): number {
  return findRoom(id)?.capacity ?? 0;
}
