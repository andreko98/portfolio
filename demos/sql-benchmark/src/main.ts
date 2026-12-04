import './styles.css';

import { DEFAULT_VOLUME, VOLUMES } from './domain/data-gen';
import type { ConsoleResult, ScenarioResult, WorkerResponse } from './domain/protocol';
import { SCENARIOS, scenarioById, type ScenarioId } from './domain/scenarios';
import { formatFactor, formatInt, formatMs, lang, scenarioText, t } from './i18n';
import { consoleView } from './ui/console-view';
import { button, h } from './ui/dom';
import { scenarioView } from './ui/scenario-view';
import { summaryView } from './ui/summary-view';
import { WorkerClient } from './worker-client';

type View =
  | { readonly kind: 'scenario'; readonly id: ScenarioId }
  | { readonly kind: 'summary' }
  | { readonly kind: 'console' };

type Status =
  | { readonly kind: 'loading' }
  | { readonly kind: 'generating'; readonly pct: number }
  | { readonly kind: 'ready' }
  | {
      readonly kind: 'running';
      readonly index: number;
      readonly total: number;
      readonly id: ScenarioId;
    }
  | { readonly kind: 'console' }
  | { readonly kind: 'error'; readonly message: string };

const state = {
  volume: DEFAULT_VOLUME as number,
  status: { kind: 'loading' } as Status,
  generationMs: 0,
  view: { kind: 'scenario', id: 'customer' } as View,
  results: new Map<ScenarioId, ScenarioResult>(),
  queue: [] as ScenarioId[],
  queueSize: 0,
  consoleSql:
    'SELECT status, COUNT(*) AS orders\nFROM service_orders\nGROUP BY status\nORDER BY orders DESC;',
  consoleResult: undefined as ConsoleResult | undefined,
};

const isBusy = (): boolean => !['ready', 'error'].includes(state.status.kind);

const client = new WorkerClient(onWorkerMessage);

// ---------------- actions ----------------

function generate(volume: number, freshWorker: boolean): void {
  if (freshWorker) client.restart();
  state.volume = volume;
  state.results.clear();
  state.queue = [];
  state.status = { kind: 'generating', pct: 0 };
  client.send({ type: 'generate', volume });
  render();
}

function runScenarios(ids: readonly ScenarioId[]): void {
  if (isBusy()) return;
  state.queue = [...ids];
  state.queueSize = ids.length;
  if (ids.length > 1) state.view = { kind: 'scenario', id: ids[0] as ScenarioId };
  state.status = { kind: 'running', index: 1, total: ids.length, id: ids[0] as ScenarioId };
  client.send({ type: 'run', ids });
  render();
}

/** sql.js cannot stop a query midway: drop the worker and rebuild the same data. */
function cancel(): void {
  generate(state.volume, true);
}

function runConsole(sql: string): void {
  if (isBusy()) return;
  state.consoleSql = sql;
  state.status = { kind: 'console' };
  client.send({ type: 'console', sql });
  render();
}

function show(view: View): void {
  state.view = view;
  render();
  document.querySelector<HTMLElement>('#view h2')?.focus();
}

// ---------------- worker messages ----------------

function onWorkerMessage(message: WorkerResponse): void {
  switch (message.type) {
    case 'progress':
      state.status = { kind: 'generating', pct: message.pct };
      break;
    case 'generated':
      state.generationMs = message.ms;
      state.status = { kind: 'ready' };
      break;
    case 'scenarioStarted': {
      const index = state.queueSize - state.queue.length + 1;
      state.status = { kind: 'running', index, total: state.queueSize, id: message.id };
      if (state.queueSize > 1) state.view = { kind: 'scenario', id: message.id };
      break;
    }
    case 'scenarioResult':
      state.results.set(message.result.id, message.result);
      state.queue = state.queue.filter((id) => id !== message.result.id);
      break;
    case 'runDone':
      if (state.queueSize > 1) state.view = { kind: 'summary' };
      state.status = { kind: 'ready' };
      break;
    case 'consoleResult':
      state.consoleResult = message.result;
      if (message.result.changed) state.results.clear();
      state.status = { kind: 'ready' };
      break;
    case 'error':
      state.status = { kind: 'error', message: message.message };
      break;
  }
  render();
}

// ---------------- rendering ----------------

const statusText = h('p', { class: 'status-text', attrs: { role: 'status' } });
const progress = h('span', { class: 'progress' }, h('span', { class: 'progress-fill' }));
const statusActions = h('span', { class: 'status-actions' });
const nav = h('ul', { class: 'nav' });
const view = h('div', { attrs: { id: 'view' } });
const volumeSelect = h('select', { attrs: { id: 'volume' } });
const volumeNote = h('p', { class: 'note' }, t('note250k'));
const runAllButton = button(t('runAll'), () => runScenarios(SCENARIOS.map((s) => s.id)), 'primary');

function renderStatus(): void {
  const s = state.status;
  const orders = formatInt(state.volume);
  let text: string;
  switch (s.kind) {
    case 'loading':
      text = t('statusLoading');
      break;
    case 'generating':
      text = t('statusGenerating', { n: orders, pct: s.pct });
      break;
    case 'running':
      text = t('statusRunning', { i: s.index, total: s.total, title: scenarioText(s.id, 'title') });
      break;
    case 'error':
      text = t('statusError', { message: s.message });
      break;
    default:
      text = t('statusReady', { n: orders, ms: formatMs(state.generationMs) });
  }
  statusText.textContent = text;
  statusText.classList.toggle('error', s.kind === 'error');
  progress.hidden = s.kind !== 'generating';
  (progress.firstElementChild as HTMLElement).style.width =
    `${s.kind === 'generating' ? s.pct : 0}%`;

  statusActions.replaceChildren();
  if (s.kind === 'running' || s.kind === 'generating' || s.kind === 'console')
    statusActions.append(button(t('cancel'), cancel));
  if (s.kind === 'error')
    statusActions.append(button(t('retry'), () => generate(state.volume, true)));
}

function navItem(
  label: string,
  current: boolean,
  onClick: () => void,
  badge?: HTMLElement,
): HTMLElement {
  const item = button('', onClick, 'nav-item');
  item.append(h('span', { class: 'nav-label' }, label));
  if (badge) item.append(badge);
  if (current) item.setAttribute('aria-current', 'page');
  return h('li', {}, item);
}

function renderNav(): void {
  const current = state.view;
  nav.replaceChildren(
    ...SCENARIOS.map((def) => {
      const result = state.results.get(def.id);
      const badge = result
        ? h('span', { class: `nav-badge ${result.kind}` }, `${formatFactor(result.factor)}×`)
        : undefined;
      const item = navItem(
        `${def.order}. ${scenarioText(def.id, 'title')}`,
        current.kind === 'scenario' && current.id === def.id,
        () => show({ kind: 'scenario', id: def.id }),
        badge,
      );
      item.firstElementChild?.setAttribute('data-order', String(def.order));
      return item;
    }),
    navItem(t('summary'), current.kind === 'summary', () => show({ kind: 'summary' })),
    navItem(t('console'), current.kind === 'console', () => show({ kind: 'console' })),
  );
}

function renderView(): void {
  const busy = isBusy();
  const current = state.view;
  if (current.kind === 'summary') {
    view.replaceChildren(summaryView(state.results, (id) => show({ kind: 'scenario', id })));
  } else if (current.kind === 'console') {
    view.replaceChildren(
      consoleView({
        sql: state.consoleSql,
        result: state.consoleResult,
        busy,
        onRun: runConsole,
        onEdit: (sql) => {
          state.consoleSql = sql;
        },
        onReset: () => generate(state.volume, true),
      }),
    );
  } else {
    view.replaceChildren(
      scenarioView({
        def: scenarioById(current.id),
        result: state.results.get(current.id),
        volume: state.volume,
        busy,
        onRun: () => runScenarios([current.id]),
      }),
    );
  }
  view.querySelector('h2')?.setAttribute('tabindex', '-1');
}

function render(): void {
  const busy = isBusy();
  runAllButton.disabled = busy;
  volumeSelect.disabled = busy && state.status.kind !== 'error';
  volumeNote.hidden = state.volume < 250_000;
  renderStatus();
  renderNav();
  // Keep the console editor (and what is being typed) while only the status changes.
  const typing =
    state.view.kind === 'console' &&
    view.contains(document.activeElement) &&
    document.activeElement?.tagName === 'TEXTAREA';
  if (!typing) renderView();
  else
    view.querySelectorAll<HTMLButtonElement>('.actions button').forEach((b) => (b.disabled = busy));
}

function mount(): void {
  document.documentElement.lang = lang;
  document.title = t('title');
  for (const volume of VOLUMES) {
    const option = h(
      'option',
      { attrs: { value: String(volume) } },
      t('volumeOption', { n: formatInt(volume) }),
    );
    option.selected = volume === state.volume;
    volumeSelect.append(option);
  }
  volumeSelect.addEventListener('change', () => {
    const volume = Number(volumeSelect.value);
    // The WebAssembly heap never shrinks: going down in size needs a fresh worker.
    // After an error the old worker may be broken, so it is replaced as well.
    generate(volume, volume < state.volume || state.status.kind === 'error');
  });

  const app = document.querySelector<HTMLElement>('#app');
  app?.replaceChildren(
    h(
      'header',
      { class: 'top' },
      h(
        'div',
        { class: 'brand' },
        h('h1', {}, t('title')),
        h('p', { class: 'subtitle' }, t('subtitle')),
      ),
      h(
        'div',
        { class: 'controls' },
        h('label', { class: 'field' }, h('span', {}, t('volume')), volumeSelect),
        runAllButton,
      ),
    ),
    h('div', { class: 'status' }, statusText, progress, statusActions),
    volumeNote,
    h(
      'div',
      { class: 'layout' },
      h('nav', { attrs: { 'aria-label': t('scenarios') } }, nav),
      h('main', {}, view, h('p', { class: 'honest' }, t('honest'))),
    ),
  );
  generate(state.volume, false);
}

mount();
