import './styles.css';

import { loadDotnet } from './dotnet-bridge';
import {
  parseEvaluation,
  parseResult,
  parseSeed,
  parseTenants,
  type DotnetApi,
} from './dotnet-types';
import { Dialog } from './dialog';
import { TranslationService, detectLang } from './i18n';
import { applyTheme, logoSvg } from './theme';
import { loadState, restoreExample, saveState, type PersistedState } from './storage';
import {
  PRIORITIES,
  type DomainError,
  type EvaluatedOrder,
  type ResultDto,
  type Status,
  type TenantConfig,
  type TenantId,
  type TransitionAction,
  type WorkOrder,
} from './types';

// The UI only displays what the C# engine returns: every rule (approval limit, allowed
// transitions, SLA) is decided in WorkOrders.Domain.

const STATUSES: readonly Status[] = [
  'PendingApproval',
  'Approved',
  'InField',
  'Completed',
  'Cancelled',
];
const FALLBACK_ERROR: DomainError = { code: 'INTERNAL_ERROR', messageKey: 'error.INTERNAL_ERROR' };

// ----------------------------- helpers -----------------------------

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label: string, onClick: () => void, className?: string): HTMLButtonElement {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function nowIso(): string {
  return new Date().toISOString();
}

// ----------------------------- state -----------------------------

const i18n = new TranslationService(detectLang());
let api: DotnetApi;
let tenants: TenantConfig[] = [];
let state: PersistedState;
let storageBlocked = false;
let filterStatus: Status | 'all' = 'all';
let search = '';
let selectedId: string | null = null;
/** Phones show either the list or the detail; wider screens show both. */
let mobileView: 'list' | 'detail' = 'list';

function activeTenant(): TenantConfig {
  return tenants.find((t) => t.id === state.activeTenantId) ?? (tenants[0] as TenantConfig);
}

function orders(): WorkOrder[] {
  return state.ordersByTenant[state.activeTenantId] ?? [];
}

function setOrders(list: WorkOrder[]): void {
  state = { ...state, ordersByTenant: { ...state.ordersByTenant, [state.activeTenantId]: list } };
  storageBlocked = !saveState(state);
}

function upsert(order: WorkOrder): void {
  setOrders([...orders().filter((o) => o.id !== order.id), order]);
}

// ----------------------------- shell (built once) -----------------------------

const ui = {
  brandName: el('strong'),
  logo: el('span', 'logo'),
  tenantSelect: el('select'),
  rules: el('p', 'rules'),
  storageNotice: el('p', 'notice warn', i18n.t('notice.storage')),
  kpis: el('section', 'kpis'),
  statusFilter: el('select'),
  searchInput: el('input'),
  layout: el('div', 'layout'),
  list: el('section', 'card list-wrap'),
  detail: el('section', 'card detail-wrap'),
  live: el('p', 'sr-only'),
};

function buildShell(root: HTMLElement): void {
  ui.tenantSelect.setAttribute('aria-label', i18n.t('tenant'));
  for (const t of tenants) {
    const option = el('option', undefined, t.name);
    option.value = t.id;
    ui.tenantSelect.append(option);
  }
  ui.tenantSelect.addEventListener('change', () => setTenant(ui.tenantSelect.value as TenantId));

  ui.statusFilter.setAttribute('aria-label', i18n.t('filter.status'));
  const all = el('option', undefined, i18n.t('filter.all'));
  all.value = 'all';
  ui.statusFilter.append(all);
  for (const status of STATUSES) {
    const option = el('option', undefined, i18n.t(`status.${status}`));
    option.value = status;
    ui.statusFilter.append(option);
  }
  ui.statusFilter.addEventListener('change', () => {
    filterStatus = ui.statusFilter.value as Status | 'all';
    renderContent();
  });

  ui.searchInput.type = 'search';
  ui.searchInput.placeholder = i18n.t('filter.search');
  ui.searchInput.setAttribute('aria-label', i18n.t('filter.search'));
  // Only the list and detail re-render, so the field keeps its focus while typing.
  ui.searchInput.addEventListener('input', () => {
    search = ui.searchInput.value;
    renderContent();
  });

  ui.live.setAttribute('aria-live', 'polite');

  const header = el('header', 'app-header');
  const brand = el('div', 'brand');
  const brandText = el('div', 'brand-text');
  brandText.append(ui.brandName, el('span', 'muted', i18n.t('app.fictional')));
  brand.append(ui.logo, brandText);
  header.append(brand, ui.tenantSelect);

  const intro = el('section', 'intro');
  const heading = el('h1', undefined, i18n.t('app.title'));
  heading.append(el('span', 'badge', i18n.t('app.engine')));
  intro.append(heading, el('p', undefined, i18n.t('app.intro')), el('p', 'tip', i18n.t('app.tip')));

  const controls = el('div', 'controls');
  controls.append(
    ui.statusFilter,
    ui.searchInput,
    button(i18n.t('action.new'), openNewOrder, 'primary'),
    button(i18n.t('action.restore'), openRestore),
  );

  ui.layout.append(ui.list, ui.detail);
  root.replaceChildren(
    intro,
    header,
    ui.rules,
    ui.storageNotice,
    ui.kpis,
    controls,
    ui.layout,
    ui.live,
  );
}

// ----------------------------- rendering -----------------------------

function renderTenant(): void {
  const tenant = activeTenant();
  applyTheme(tenant);
  ui.tenantSelect.value = tenant.id;
  ui.brandName.textContent = tenant.name;
  ui.logo.replaceChildren(logoSvg(tenant));
  const sla = PRIORITIES.map((p) => `${p} ${tenant.slaHours[p]}h`).join(' · ');
  ui.rules.replaceChildren(
    el(
      'span',
      undefined,
      i18n.t('rule.threshold', { value: i18n.currency(tenant.approvalThresholdCents) }),
    ),
    el('span', undefined, i18n.t('rule.sla', { values: sla })),
  );
  renderContent();
}

function renderContent(): void {
  ui.storageNotice.hidden = !storageBlocked;
  const evaluation = parseEvaluation(api.EvaluateOrders(JSON.stringify(orders()), nowIso()));
  const { summary } = evaluation;
  ui.kpis.replaceChildren(
    kpi(i18n.t('kpi.total'), summary.total),
    kpi(i18n.t('kpi.pendingApproval'), summary.pendingApproval),
    kpi(i18n.t('kpi.atRisk'), summary.slaAtRisk, summary.slaAtRisk > 0 ? 'warn' : ''),
    kpi(i18n.t('kpi.slaBreached'), summary.slaBreached, summary.slaBreached > 0 ? 'bad' : ''),
  );

  const term = search.trim().toLowerCase();
  const visible = evaluation.orders
    .filter(({ order }) => filterStatus === 'all' || order.status === filterStatus)
    .filter(({ order }) =>
      term ? `${order.code} ${order.title} ${order.location}`.toLowerCase().includes(term) : true,
    )
    .sort((a, b) => Date.parse(a.order.dueAt) - Date.parse(b.order.dueAt));

  const selected = visible.find(({ order }) => order.id === selectedId) ?? visible[0];
  renderList(visible, selected?.order.id);
  if (selected) renderDetail(selected);
  else ui.detail.replaceChildren(el('p', 'muted', i18n.t('empty.orders')));
  ui.layout.dataset['view'] = selected ? mobileView : 'list';
}

function kpi(label: string, value: number, tone = ''): HTMLElement {
  const card = el('div', `kpi ${tone}`);
  card.append(el('span', 'kpi-value', String(value)), el('span', 'kpi-label', label));
  return card;
}

function renderList(visible: readonly EvaluatedOrder[], currentId: string | undefined): void {
  if (visible.length === 0) {
    ui.list.replaceChildren(el('p', 'muted', i18n.t('empty.orders')));
    return;
  }
  const list = el('ul', 'list');
  for (const { order, sla } of visible) {
    const item = button(
      '',
      () => {
        selectedId = order.id;
        mobileView = 'detail';
        renderContent();
        ui.detail.querySelector('h2')?.focus();
      },
      'order-item',
    );
    if (order.id === currentId) item.setAttribute('aria-current', 'true');
    const top = el('span', 'order-top');
    top.append(el('span', 'code', order.code), el('span', 'order-title', order.title));
    const pills = el('span', 'pills');
    pills.append(
      el('span', 'pill status', i18n.t(`status.${order.status}`)),
      el('span', `pill ${sla.state.toLowerCase()}`, i18n.t(`sla.${sla.state}`)),
    );
    item.append(top, pills);
    const li = el('li');
    li.append(item);
    list.append(li);
  }
  ui.list.replaceChildren(list);
}

function renderDetail({ order, sla }: EvaluatedOrder): void {
  const back = button(
    i18n.t('action.back'),
    () => {
      mobileView = 'list';
      renderContent();
    },
    'back-btn',
  );
  const title = el('h2', undefined, `${order.code} · ${order.title}`);
  title.tabIndex = -1;

  const tenant = activeTenant();
  const limit = i18n.currency(tenant.approvalThresholdCents);
  const neededApproval = order.auditLog[0]?.toStatus === 'PendingApproval';

  const meta = el('dl', 'meta');
  addMeta(meta, i18n.t('field.status'), i18n.t(`status.${order.status}`));
  addMeta(meta, i18n.t('field.sla'), i18n.t(`sla.${sla.state}`), `sla-${sla.state.toLowerCase()}`);
  addMeta(meta, i18n.t('field.due'), i18n.date(order.dueAt));
  addMeta(meta, i18n.t('field.priority'), order.priority);
  addMeta(meta, i18n.t('field.location'), order.location);
  addMeta(meta, i18n.t('field.cost'), i18n.currency(order.estimatedCostCents));
  addMeta(
    meta,
    i18n.t('field.rule'),
    i18n.t(neededApproval ? 'rule.neededApproval' : 'rule.autoApproved', { value: limit }),
  );
  if (order.approvedBy) addMeta(meta, i18n.t('field.approver'), order.approvedBy);
  if (order.technicianName) addMeta(meta, i18n.t('field.technician'), order.technicianName);

  ui.detail.replaceChildren(back, title, meta, actionsFor(order), auditTrail(order));
}

function addMeta(dl: HTMLElement, key: string, value: string, tone = ''): void {
  dl.append(el('dt', undefined, key), el('dd', tone, value));
}

/** The next step the order allows, plus cancel; closed orders show none. */
function actionsFor(order: WorkOrder): HTMLElement {
  const area = el('div', 'actions');
  const next: Partial<
    Record<Status, { action: TransitionAction; field: string; label: string; long?: boolean }>
  > = {
    PendingApproval: {
      action: 'approve',
      field: i18n.t('field.approver'),
      label: i18n.t('action.approve'),
    },
    Approved: {
      action: 'dispatch',
      field: i18n.t('field.technician'),
      label: i18n.t('action.dispatch'),
    },
    InField: {
      action: 'complete',
      field: i18n.t('field.note'),
      label: i18n.t('action.complete'),
      long: true,
    },
  };
  const step = next[order.status];
  if (!step) return area;

  const form = el('form', 'step-form');
  const label = el('label', 'field');
  const input = el('input');
  input.type = 'text';
  input.maxLength = step.long ? 200 : 60;
  input.placeholder = i18n.t(step.long ? 'placeholder.note' : 'placeholder.person');
  label.append(el('span', undefined, step.field), input);
  const submit = el('button', 'primary', step.label);
  submit.type = 'submit';
  const error = el('p', 'form-error');
  error.setAttribute('role', 'alert');
  form.append(label, submit, error);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value;
    const request =
      step.action === 'approve'
        ? { action: step.action, actor: value, approver: value }
        : step.action === 'dispatch'
          ? { action: step.action, actor: i18n.t('actor.dispatch'), technicianName: value }
          : {
              action: step.action,
              actor: order.technicianName ?? i18n.t('actor.dispatch'),
              note: value,
            };
    const result = transition(order, request);
    if (!result.ok) error.textContent = i18n.error(result.error ?? FALLBACK_ERROR);
  });

  area.append(
    form,
    button(i18n.t('action.cancel'), () => openCancel(order), 'danger'),
  );
  return area;
}

function auditTrail(order: WorkOrder): HTMLElement {
  const section = el('section', 'audit');
  section.append(el('h3', undefined, i18n.t('field.audit')));
  const list = el('ol');
  for (const entry of [...order.auditLog].sort((a, b) => a.sequence - b.sequence)) {
    const item = el('li');
    const line = el('div');
    line.append(
      el('strong', undefined, i18n.t(`audit.${entry.action}`)),
      el('span', 'muted', ` · ${entry.actor} · ${i18n.date(entry.timestamp)}`),
    );
    item.append(line);
    if (entry.note && entry.action !== 'approve' && entry.action !== 'dispatch')
      item.append(el('div', 'note', entry.note));
    list.append(item);
  }
  section.append(list);
  return section;
}

function announce(message: string): void {
  ui.live.textContent = message;
}

// ----------------------------- actions -----------------------------

function setTenant(id: TenantId): void {
  state = { ...state, activeTenantId: id };
  storageBlocked = !saveState(state);
  selectedId = null;
  mobileView = 'list';
  renderTenant();
}

function transition(
  order: WorkOrder,
  request: {
    action: TransitionAction;
    actor: string;
    approver?: string;
    technicianName?: string;
    note?: string;
    reason?: string;
  },
): ResultDto<WorkOrder> {
  const result = parseResult(
    api.TransitionOrder(JSON.stringify(order), JSON.stringify(request), nowIso()),
  );
  if (result.ok && result.value) {
    upsert(result.value);
    selectedId = result.value.id;
    renderContent();
    announce(
      i18n.t('announce.changed', {
        code: result.value.code,
        status: i18n.t(`status.${result.value.status}`),
      }),
    );
    ui.detail.querySelector('h2')?.focus();
  }
  return result;
}

function openCancel(order: WorkOrder): void {
  const form = el('form');
  const label = el('label', 'field');
  const input = el('input');
  input.type = 'text';
  input.maxLength = 200;
  label.append(el('span', undefined, i18n.t('field.reason')), input);
  const error = el('p', 'form-error');
  error.setAttribute('role', 'alert');
  form.append(label, error);

  const confirm = el('button', 'danger', i18n.t('action.cancel'));
  confirm.type = 'button';
  const dialog = new Dialog(
    `${i18n.t('action.cancel')} ${order.code}`,
    form,
    [button(i18n.t('action.keep'), () => dialog.close()), confirm],
    () => undefined,
  );
  const submit = (): void => {
    const result = parseResult(
      api.TransitionOrder(
        JSON.stringify(order),
        JSON.stringify({ action: 'cancel', actor: i18n.t('actor.dispatch'), reason: input.value }),
        nowIso(),
      ),
    );
    if (!result.ok || !result.value) {
      error.textContent = i18n.error(result.error ?? FALLBACK_ERROR);
      return;
    }
    dialog.close();
    upsert(result.value);
    renderContent();
    announce(
      i18n.t('announce.changed', { code: result.value.code, status: i18n.t('status.Cancelled') }),
    );
  };
  confirm.addEventListener('click', submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  dialog.open();
}

function openRestore(): void {
  const confirm = el('button', 'primary', i18n.t('restore.yes'));
  confirm.type = 'button';
  const dialog = new Dialog(
    i18n.t('restore.title'),
    el('p', undefined, i18n.t('restore.body')),
    [button(i18n.t('action.close'), () => dialog.close()), confirm],
    () => undefined,
  );
  confirm.addEventListener('click', () => {
    const activeTenantId = state.activeTenantId;
    state = { ...restoreExample(parseSeed(api.CreateSeed(nowIso(), i18n.lang))), activeTenantId };
    storageBlocked = !saveState(state);
    selectedId = null;
    mobileView = 'list';
    dialog.close();
    renderTenant();
    announce(i18n.t('announce.restored'));
  });
  dialog.open();
}

function openNewOrder(): void {
  const form = el('form', 'new-order');
  const title = el('input');
  title.maxLength = 80;
  title.required = true;
  const location = el('input');
  location.maxLength = 60;
  location.required = true;
  const priority = el('select');
  for (const p of PRIORITIES) {
    const option = el('option', undefined, p);
    option.value = p;
    priority.append(option);
  }
  priority.value = 'P2';
  const cost = el('input');
  cost.type = 'number';
  cost.inputMode = 'decimal';
  cost.min = '0.01';
  cost.step = '0.01';
  cost.value = '5000';
  const error = el('p', 'form-error');
  error.setAttribute('role', 'alert');

  form.append(
    field(i18n.t('field.title'), title),
    field(i18n.t('field.location'), location),
    field(i18n.t('field.priority'), priority, i18n.t('priority.hint')),
    field(i18n.t('field.cost'), cost),
    error,
  );
  // Hidden submit so Enter in any field submits (the visible button sits in the dialog footer).
  const hiddenSubmit = el('button');
  hiddenSubmit.type = 'submit';
  hiddenSubmit.hidden = true;
  form.append(hiddenSubmit);

  const create = el('button', 'primary', i18n.t('action.create'));
  create.type = 'button';
  const dialog = new Dialog(
    i18n.t('new.title', { tenant: activeTenant().name }),
    form,
    [button(i18n.t('action.close'), () => dialog.close()), create],
    () => undefined,
  );

  const submit = (): void => {
    const payload = {
      tenantId: state.activeTenantId,
      title: title.value,
      location: location.value,
      priority: priority.value,
      // The engine works in cents, like the money columns it models.
      estimatedCostCents: Math.round((Number(cost.value) || 0) * 100),
      actor: i18n.t('actor.desk'),
    };
    const result = parseResult(
      api.CreateOrder(JSON.stringify(payload), JSON.stringify(orders()), nowIso()),
    );
    if (!result.ok || !result.value) {
      error.textContent = i18n.error(result.error ?? FALLBACK_ERROR);
      return;
    }
    const created = result.value;
    dialog.close();
    upsert(created);
    filterStatus = 'all';
    ui.statusFilter.value = 'all';
    search = '';
    ui.searchInput.value = '';
    selectedId = created.id;
    mobileView = 'detail';
    renderContent();
    announce(
      i18n.t('announce.created', {
        code: created.code,
        status: i18n.t(`status.${created.status}`),
      }),
    );
    ui.detail.querySelector('h2')?.focus();
  };
  create.addEventListener('click', submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  dialog.open();
}

function field(labelText: string, input: HTMLElement, hint?: string): HTMLElement {
  const wrap = el('label', 'field');
  wrap.append(el('span', undefined, labelText), input);
  if (hint) wrap.append(el('small', 'muted', hint));
  return wrap;
}

// ----------------------------- start -----------------------------

async function init(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;
  const status = el('p', 'loading', i18n.t('loading'));
  status.setAttribute('role', 'status');
  root.replaceChildren(status);

  try {
    api = await loadDotnet();
    tenants = parseTenants(api.GetTenants());
    if (tenants.length === 0) throw new Error('No tenants');
    const loaded = loadState(parseSeed(api.CreateSeed(nowIso(), i18n.lang)));
    state = loaded.state;
    storageBlocked = loaded.storageBlocked;
  } catch {
    // Safe message only; the cause stays out of the UI.
    const failure = el('div', 'error');
    failure.setAttribute('role', 'alert');
    failure.append(
      el('p', undefined, i18n.t('loading.failed')),
      button(i18n.t('retry'), () => void init()),
    );
    root.replaceChildren(failure);
    return;
  }
  buildShell(root);
  renderTenant();
}

void init();
