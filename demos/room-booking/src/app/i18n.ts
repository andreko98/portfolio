import { Injectable, signal } from '@angular/core';

import { BookingErrorCode } from './domain/booking';

export type Lang = 'pt' | 'en';
export type Params = Record<string, string | number>;

const LOCALES: Record<Lang, string> = { pt: 'pt-BR', en: 'en-US' };

const DICT: Record<Lang, Record<string, string>> = {
  pt: {
    'app.title': 'Agenda de Salas',
    'app.subtitle': 'Reserva de salas da empresa',
    'app.lang': 'Idioma',
    'nav.week': 'Agenda semanal',
    'nav.new': 'Nova reserva',
    'nav.mine': 'Minhas reservas',
    'nav.report': 'Ocupação',
    'nav.restore': 'Restaurar dados de exemplo',
    'time.local': 'Horário local',
    'week.prev': 'Semana anterior',
    'week.next': 'Próxima semana',
    'week.today': 'Hoje',
    'week.daySelector': 'Dia',
    'weekend.notice': 'Fim de semana: a agenda abre na próxima segunda-feira.',
    'calendar.free': 'Horário livre',
    'calendar.past': 'Horário passado',
    'calendar.now': 'agora',
    'calendar.bookingAria': '{title}, {start}–{end}, {room}',
    'room.filter': 'Sala',
    'room.aurora': 'Sala Aurora',
    'room.orion': 'Sala Órion',
    'room.atlas': 'Auditório Atlas',
    'room.foco': 'Sala Foco',
    'resource.tv': 'TV',
    'resource.videoconf': 'Videoconferência',
    'resource.whiteboard': 'Quadro branco',
    'resource.projector': 'Projetor',
    'resource.microphone': 'Microfone',
    'resource.none': '—',
    'form.title': 'Nova reserva',
    'form.room': 'Sala',
    'form.date': 'Data',
    'form.start': 'Início',
    'form.end': 'Fim',
    'form.titleField': 'Título',
    'form.owner': 'Responsável',
    'form.participants': 'Nº de participantes',
    'form.submit': 'Reservar',
    'form.cancel': 'Cancelar',
    'form.capacity': 'Capacidade: {n}',
    'form.live.ok': 'Sem conflito',
    'form.live.checking': 'Verificando…',
    'mine.title': 'Minhas reservas',
    'mine.search': 'Buscar por título ou responsável',
    'mine.searchLabel': 'Busca',
    'mine.filterRoom': 'Filtrar por sala',
    'mine.allRooms': 'Todas as salas',
    'mine.cancel': 'Cancelar',
    'mine.cancelTitle': 'Cancelar reserva',
    'mine.cancelConfirm': 'Cancelar a reserva "{title}"?',
    'mine.cancelYes': 'Cancelar reserva',
    'mine.cancelNo': 'Voltar',
    'mine.empty': 'Nenhuma reserva encontrada.',
    'mine.when': 'Quando',
    'mine.room': 'Sala',
    'mine.owner': 'Responsável',
    'mine.participants': 'Participantes',
    'restore.title': 'Restaurar dados de exemplo',
    'restore.confirm': 'Restaurar os dados de exemplo? Isso substitui todas as suas reservas.',
    'restore.yes': 'Restaurar',
    'restore.no': 'Voltar',
    'report.title': 'Ocupação',
    'report.week': 'Semana',
    'report.prev': 'Semana anterior',
    'report.next': 'Próxima semana',
    'report.room': 'Sala',
    'report.percent': '% de ocupação',
    'report.hours': 'Horas reservadas',
    'report.totalHours': 'Total de horas reservadas',
    'report.busiestDay': 'Dia mais movimentado',
    'report.peak': 'Horário de pico',
    'report.empty': 'Sem reservas nesta semana.',
    'report.ofWeek': 'de {n} h úteis',
    'toast.created': 'Reserva criada.',
    'toast.cancelled': 'Reserva cancelada.',
    'toast.undoConflict': 'Não foi possível desfazer: o horário já foi reservado.',
    'toast.undo': 'Desfazer',
    'toast.restored': 'Dados de exemplo restaurados.',
    'notice.storage': 'Armazenamento indisponível: funcionando apenas em memória.',
    'error.CONFLICT': "Conflita com '{conflictTitle}' das {conflictStart} às {conflictEnd}.",
    'error.OUTSIDE_BUSINESS_HOURS': 'Fora do horário comercial (seg–sex, 08:00–19:00).',
    'error.CAPACITY_EXCEEDED': 'Participantes acima da capacidade da sala.',
    'error.IN_THE_PAST': 'Não é possível reservar no passado.',
    'error.INVALID_DURATION':
      'Duração inválida (mín. 30 min, máx. 4 h, fim após início, mesmo dia).',
    'error.NOT_ALIGNED': 'Início e fim devem estar em blocos de 30 min.',
    'error.TITLE_INVALID': 'Título de 3 a 80 caracteres.',
    'error.OWNER_INVALID': 'Responsável de 2 a 60 caracteres.',
    'error.INVALID_ROOM': 'Sala inválida.',
    'error.INVALID_DATE': 'Data inválida.',
    'error.INVALID_TIME': 'Horário inválido.',
    'error.NOT_SAME_DAY': 'A reserva deve começar e terminar no mesmo dia.',
    'error.CANNOT_CANCEL_PAST': 'Só é possível cancelar reservas que ainda não começaram.',
    'dialog.close': 'Fechar',
  },
  en: {
    'app.title': 'Room Booking',
    'app.subtitle': 'Company room reservations',
    'app.lang': 'Language',
    'nav.week': 'Weekly schedule',
    'nav.new': 'New booking',
    'nav.mine': 'My bookings',
    'nav.report': 'Occupancy',
    'nav.restore': 'Restore sample data',
    'time.local': 'Local time',
    'week.prev': 'Previous week',
    'week.next': 'Next week',
    'week.today': 'Today',
    'week.daySelector': 'Day',
    'weekend.notice': 'Weekend: the schedule opens on the next Monday.',
    'calendar.free': 'Free slot',
    'calendar.past': 'Past time',
    'calendar.now': 'now',
    'calendar.bookingAria': '{title}, {start}–{end}, {room}',
    'room.filter': 'Room',
    'room.aurora': 'Aurora Room',
    'room.orion': 'Orion Room',
    'room.atlas': 'Atlas Auditorium',
    'room.foco': 'Focus Room',
    'resource.tv': 'TV',
    'resource.videoconf': 'Video conferencing',
    'resource.whiteboard': 'Whiteboard',
    'resource.projector': 'Projector',
    'resource.microphone': 'Microphone',
    'resource.none': '—',
    'form.title': 'New booking',
    'form.room': 'Room',
    'form.date': 'Date',
    'form.start': 'Start',
    'form.end': 'End',
    'form.titleField': 'Title',
    'form.owner': 'Owner',
    'form.participants': 'Number of participants',
    'form.submit': 'Book',
    'form.cancel': 'Cancel',
    'form.capacity': 'Capacity: {n}',
    'form.live.ok': 'No conflict',
    'form.live.checking': 'Checking…',
    'mine.title': 'My bookings',
    'mine.search': 'Search by title or owner',
    'mine.searchLabel': 'Search',
    'mine.filterRoom': 'Filter by room',
    'mine.allRooms': 'All rooms',
    'mine.cancel': 'Cancel',
    'mine.cancelTitle': 'Cancel booking',
    'mine.cancelConfirm': 'Cancel the booking "{title}"?',
    'mine.cancelYes': 'Cancel booking',
    'mine.cancelNo': 'Go back',
    'mine.empty': 'No bookings found.',
    'mine.when': 'When',
    'mine.room': 'Room',
    'mine.owner': 'Owner',
    'mine.participants': 'Participants',
    'restore.title': 'Restore sample data',
    'restore.confirm': 'Restore sample data? This replaces all your bookings.',
    'restore.yes': 'Restore',
    'restore.no': 'Go back',
    'report.title': 'Occupancy',
    'report.week': 'Week',
    'report.prev': 'Previous week',
    'report.next': 'Next week',
    'report.room': 'Room',
    'report.percent': '% occupancy',
    'report.hours': 'Reserved hours',
    'report.totalHours': 'Total reserved hours',
    'report.busiestDay': 'Busiest day',
    'report.peak': 'Peak time',
    'report.empty': 'No bookings this week.',
    'report.ofWeek': 'of {n} h business',
    'toast.created': 'Booking created.',
    'toast.cancelled': 'Booking cancelled.',
    'toast.undoConflict': 'Could not undo: the slot has been booked meanwhile.',
    'toast.undo': 'Undo',
    'toast.restored': 'Sample data restored.',
    'notice.storage': 'Storage unavailable: running in memory only.',
    'error.CONFLICT': "Conflicts with '{conflictTitle}' from {conflictStart} to {conflictEnd}.",
    'error.OUTSIDE_BUSINESS_HOURS': 'Outside business hours (Mon–Fri, 08:00–19:00).',
    'error.CAPACITY_EXCEEDED': 'Participants exceed room capacity.',
    'error.IN_THE_PAST': 'Cannot book in the past.',
    'error.INVALID_DURATION': 'Invalid duration (min 30 min, max 4 h, end after start, same day).',
    'error.NOT_ALIGNED': 'Start and end must be on 30-minute boundaries.',
    'error.TITLE_INVALID': 'Title must be 3–80 characters.',
    'error.OWNER_INVALID': 'Owner must be 2–60 characters.',
    'error.INVALID_ROOM': 'Invalid room.',
    'error.INVALID_DATE': 'Invalid date.',
    'error.INVALID_TIME': 'Invalid time.',
    'error.NOT_SAME_DAY': 'Booking must start and end on the same day.',
    'error.CANNOT_CANCEL_PAST': 'Only bookings that have not started can be cancelled.',
    'dialog.close': 'Close',
  },
};

const FALLBACK_KEY: Record<string, string> = {};

@Injectable({ providedIn: 'root' })
export class TranslationService {
  readonly lang = signal<Lang>('pt');

  constructor() {
    const params = new URLSearchParams(globalThis.location?.search ?? '');
    const value = (params.get('lang') ?? '').toLowerCase();
    this.lang.set(value === 'en' ? 'en' : 'pt');
    this.applyDocument();
  }

  locale(): string {
    return LOCALES[this.lang()];
  }

  t(key: string, params?: Params): string {
    const dict = DICT[this.lang()] ?? DICT.pt;
    let template = dict[key] ?? DICT.pt[key] ?? FALLBACK_KEY[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        template = template.split(`{${name}}`).join(String(value));
      }
    }
    return template;
  }

  error(code: BookingErrorCode, params?: Params): string {
    return this.t(`error.${code}`, params);
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  }

  /** Compact day label for the phone day tabs, e.g. "sex. 4". */
  formatDayTab(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { weekday: 'short', day: 'numeric' }).format(
      date,
    );
  }

  formatDateShort(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    }).format(date);
  }

  formatTime(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { hour: '2-digit', minute: '2-digit' }).format(
      date,
    );
  }

  formatDateTime(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  /** 0..100 -> localized percentage, e.g. "3,6%" in pt-BR. */
  formatPercent(value: number): string {
    return new Intl.NumberFormat(this.locale(), {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(value / 100);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat(this.locale()).format(value);
  }

  applyDocument(): void {
    const doc = globalThis.document;
    if (!doc) return;
    doc.documentElement.setAttribute('lang', this.lang());
    doc.title = this.t('app.title');
  }
}
