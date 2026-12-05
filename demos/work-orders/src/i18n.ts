// Simple i18n. ?lang=pt|en (default pt). `Intl` currency/dates. No @angular/localize. No exception/stack to UI.

import { DOMAIN_ERROR_CODES, type DomainError, type DomainErrorCode } from './types';

export type Lang = 'pt' | 'en';
const LOCALES: Record<Lang, string> = { pt: 'pt-BR', en: 'en-US' };

const PT = {
  'app.title': 'Ordens de Serviço White-Label',
  'app.intro':
    'Ordens de serviço com regras por empresa: alçada de aprovação, SLA por prioridade e trilha de auditoria. As regras são C# (.NET 10) compilado para WebAssembly e rodam no seu navegador.',
  'app.tip':
    'Experimente: crie uma OS de R$ 5.000 nas duas empresas. Na Voltaris ela precisa de aprovação; na Logvia, não.',
  'app.fictional': 'Empresas e dados fictícios',
  'app.engine': 'C# · .NET 10 · WebAssembly',
  tenant: 'Empresa',
  'rule.threshold': 'Aprovação acima de {value}',
  'rule.sla': 'SLA: {values}',
  'kpi.total': 'Ordens',
  'kpi.pendingApproval': 'Aguardando aprovação',
  'kpi.atRisk': 'SLA em risco',
  'kpi.slaBreached': 'SLA estourado',
  'filter.status': 'Filtrar por status',
  'filter.all': 'Todos os status',
  'filter.search': 'Buscar por título ou local',
  'action.new': 'Nova OS',
  'action.create': 'Criar OS',
  'action.restore': 'Restaurar exemplo',
  'action.back': 'Voltar à lista',
  'action.approve': 'Aprovar',
  'action.dispatch': 'Enviar a campo',
  'action.complete': 'Concluir',
  'action.cancel': 'Cancelar OS',
  'action.keep': 'Manter OS',
  'action.close': 'Fechar',
  'field.approver': 'Quem aprova',
  'field.technician': 'Equipe ou técnico',
  'field.note': 'Laudo técnico',
  'field.reason': 'Motivo do cancelamento',
  'field.title': 'Título',
  'field.location': 'Local',
  'field.priority': 'Prioridade',
  'field.cost': 'Custo estimado (R$)',
  'field.status': 'Status',
  'field.sla': 'SLA',
  'field.due': 'Prazo',
  'field.rule': 'Regra aplicada',
  'field.audit': 'Trilha de auditoria',
  'placeholder.person': 'Nome fictício',
  'placeholder.note': 'O que foi feito',
  'status.PendingApproval': 'Aguardando aprovação',
  'status.Approved': 'Aprovada',
  'status.InField': 'Em campo',
  'status.Completed': 'Concluída',
  'status.Cancelled': 'Cancelada',
  'sla.OnTrack': 'No prazo',
  'sla.AtRisk': 'Em risco',
  'sla.Breached': 'Atrasada',
  'sla.Met': 'SLA cumprido',
  'sla.NotApplicable': 'Sem SLA',
  'actor.desk': 'Central de atendimento',
  'actor.dispatch': 'Central de despacho',
  'audit.created': 'aberta',
  'audit.approve': 'aprovada',
  'audit.dispatch': 'enviada a campo',
  'audit.complete': 'concluída',
  'audit.cancel': 'cancelada',
  'rule.neededApproval': 'Acima da alçada de {value}: exigiu aprovação.',
  'rule.autoApproved': 'Dentro da alçada de {value}: aprovada na abertura.',
  'priority.hint': 'P1 é a mais urgente.',
  loading: 'Carregando o motor .NET (WebAssembly)…',
  'loading.failed': 'Não foi possível carregar o motor .NET.',
  retry: 'Tentar novamente',
  'empty.orders': 'Nenhuma OS encontrada.',
  'restore.title': 'Restaurar exemplo',
  'restore.body': 'Isso substitui as ordens das duas empresas pelos dados de exemplo.',
  'restore.yes': 'Restaurar',
  'new.title': 'Nova OS · {tenant}',
  'notice.storage': 'O navegador bloqueou o armazenamento: as mudanças valem só nesta visita.',
  'announce.created': 'OS {code} criada: {status}.',
  'announce.changed': 'OS {code}: {status}.',
  'announce.restored': 'Dados de exemplo restaurados.',
  'error.TENANT_NOT_FOUND': 'Empresa não encontrada.',
  'error.INVALID_TITLE': 'O título precisa ter de 3 a 80 caracteres.',
  'error.INVALID_LOCATION': 'O local precisa ter de 2 a 60 caracteres.',
  'error.INVALID_COST': 'Informe um custo maior que zero.',
  'error.INVALID_PRIORITY': 'Prioridade inválida.',
  'error.INVALID_TRANSITION': 'Essa mudança de status não é permitida.',
  'error.TERMINAL_STATUS': 'Esta OS já foi encerrada e não muda mais.',
  'error.APPROVER_REQUIRED': 'Informe quem aprova.',
  'error.TECHNICIAN_REQUIRED': 'Informe a equipe ou o técnico.',
  'error.NOTE_REQUIRED': 'Descreva o que foi feito.',
  'error.REASON_REQUIRED': 'Informe o motivo do cancelamento.',
  'error.TEXT_TOO_LONG': 'Texto longo demais (até 60 caracteres para nomes e 200 para descrições).',
  'error.INCONSISTENT_ORDER':
    'Os dados desta OS foram alterados fora do sistema. Use “Restaurar exemplo”.',
  'error.INVALID_JSON': 'Dados inválidos.',
  'error.INTERNAL_ERROR': 'Erro inesperado. Tente de novo.',
};

type Key = keyof typeof PT;

const EN: Record<Key, string> = {
  'app.title': 'White-Label Work Orders',
  'app.intro':
    'Work orders with per-company rules: approval limits, SLA by priority and an audit trail. The rules are C# (.NET 10) compiled to WebAssembly, running in your browser.',
  'app.tip':
    'Try it: create a R$ 5,000 order in both companies. Voltaris needs an approval; Logvia does not.',
  'app.fictional': 'Fictional companies and data',
  'app.engine': 'C# · .NET 10 · WebAssembly',
  tenant: 'Company',
  'rule.threshold': 'Approval above {value}',
  'rule.sla': 'SLA: {values}',
  'kpi.total': 'Orders',
  'kpi.pendingApproval': 'Awaiting approval',
  'kpi.atRisk': 'SLA at risk',
  'kpi.slaBreached': 'SLA breached',
  'filter.status': 'Filter by status',
  'filter.all': 'All statuses',
  'filter.search': 'Search title or location',
  'action.new': 'New order',
  'action.create': 'Create order',
  'action.restore': 'Restore example',
  'action.back': 'Back to list',
  'action.approve': 'Approve',
  'action.dispatch': 'Send to field',
  'action.complete': 'Complete',
  'action.cancel': 'Cancel order',
  'action.keep': 'Keep order',
  'action.close': 'Close',
  'field.approver': 'Approved by',
  'field.technician': 'Team or technician',
  'field.note': 'Technical report',
  'field.reason': 'Cancellation reason',
  'field.title': 'Title',
  'field.location': 'Location',
  'field.priority': 'Priority',
  'field.cost': 'Estimated cost (R$)',
  'field.status': 'Status',
  'field.sla': 'SLA',
  'field.due': 'Due',
  'field.rule': 'Rule applied',
  'field.audit': 'Audit trail',
  'placeholder.person': 'Fictional name',
  'placeholder.note': 'What was done',
  'status.PendingApproval': 'Awaiting approval',
  'status.Approved': 'Approved',
  'status.InField': 'In field',
  'status.Completed': 'Completed',
  'status.Cancelled': 'Cancelled',
  'sla.OnTrack': 'On track',
  'sla.AtRisk': 'At risk',
  'sla.Breached': 'Overdue',
  'sla.Met': 'SLA met',
  'sla.NotApplicable': 'No SLA',
  'actor.desk': 'Service desk',
  'actor.dispatch': 'Dispatch desk',
  'audit.created': 'opened',
  'audit.approve': 'approved',
  'audit.dispatch': 'sent to field',
  'audit.complete': 'completed',
  'audit.cancel': 'cancelled',
  'rule.neededApproval': 'Above the {value} limit: needed approval.',
  'rule.autoApproved': 'Within the {value} limit: approved on opening.',
  'priority.hint': 'P1 is the most urgent.',
  loading: 'Loading the .NET engine (WebAssembly)…',
  'loading.failed': 'Could not load the .NET engine.',
  retry: 'Try again',
  'empty.orders': 'No work orders found.',
  'restore.title': 'Restore example',
  'restore.body': "This replaces both companies' orders with the example data.",
  'restore.yes': 'Restore',
  'new.title': 'New order · {tenant}',
  'notice.storage': 'The browser blocked storage: changes last only for this visit.',
  'announce.created': 'Order {code} created: {status}.',
  'announce.changed': 'Order {code}: {status}.',
  'announce.restored': 'Example data restored.',
  'error.TENANT_NOT_FOUND': 'Company not found.',
  'error.INVALID_TITLE': 'The title needs 3 to 80 characters.',
  'error.INVALID_LOCATION': 'The location needs 2 to 60 characters.',
  'error.INVALID_COST': 'Enter a cost above zero.',
  'error.INVALID_PRIORITY': 'Invalid priority.',
  'error.INVALID_TRANSITION': 'That status change is not allowed.',
  'error.TERMINAL_STATUS': 'This order is closed and can no longer change.',
  'error.APPROVER_REQUIRED': 'Enter who approves.',
  'error.TECHNICIAN_REQUIRED': 'Enter the team or technician.',
  'error.NOTE_REQUIRED': 'Describe what was done.',
  'error.REASON_REQUIRED': 'Enter the cancellation reason.',
  'error.TEXT_TOO_LONG': 'Text too long (up to 60 characters for names and 200 for descriptions).',
  'error.INCONSISTENT_ORDER': 'This order was changed outside the system. Use “Restore example”.',
  'error.INVALID_JSON': 'Invalid data.',
  'error.INTERNAL_ERROR': 'Unexpected error. Please try again.',
};

const STRINGS: Record<Lang, Record<string, string>> = { pt: PT, en: EN };

export function detectLang(
  search = typeof window !== 'undefined' ? window.location.search : '',
): Lang {
  const value = (new URLSearchParams(search).get('lang') ?? '').toLowerCase();
  return value === 'en' ? 'en' : 'pt';
}

export class TranslationService {
  readonly lang: Lang;

  constructor(lang: Lang) {
    this.lang = lang;
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', lang);
      document.title = this.t('app.title');
    }
  }

  locale(): string {
    return LOCALES[this.lang];
  }

  t(key: string, params?: Record<string, string | number>): string {
    const dict = STRINGS[this.lang];
    let template = dict[key] ?? STRINGS.pt[key] ?? key;
    if (params)
      for (const [k, v] of Object.entries(params))
        template = template.split(`{${k}}`).join(String(v));
    return template;
  }

  error(error: DomainError | DomainErrorCode): string {
    const code = typeof error === 'string' ? error : error.code;
    const key = typeof error === 'string' ? `error.${error}` : error.messageKey;
    return this.t(key) === key ? this.t(`error.${code}`) : this.t(key);
  }

  currency(cents: number): string {
    return new Intl.NumberFormat(this.locale(), { style: 'currency', currency: 'BRL' }).format(
      cents / 100,
    );
  }

  date(iso: string): string {
    const ms = Date.parse(iso);
    return Number.isNaN(ms)
      ? iso
      : new Intl.DateTimeFormat(this.locale(), { dateStyle: 'short', timeStyle: 'short' }).format(
          new Date(ms),
        );
  }
}

// completeness guard (no code without translation) — used by tests
export const ERROR_MESSAGE_KEYS: readonly string[] = DOMAIN_ERROR_CODES.map((c) => `error.${c}`);
