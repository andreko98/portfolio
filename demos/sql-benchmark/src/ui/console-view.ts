// Free SQL console on the same database. Results are capped by the engine, not here.

import type { ConsoleResult } from '../domain/protocol';
import { formatInt, formatMs, t } from '../i18n';
import { button, h } from './dom';

const EXAMPLES = [
  'SELECT status, COUNT(*) AS orders\nFROM service_orders\nGROUP BY status\nORDER BY orders DESC;',
  "SELECT c.name, COUNT(*) AS orders, SUM(o.total_cents) / 100.0 AS total\nFROM service_orders o\nJOIN customers c ON c.id = o.customer_id\nWHERE o.created_at >= '2026-11-01'\nGROUP BY c.id\nORDER BY total DESC\nLIMIT 10;",
  "EXPLAIN QUERY PLAN\nSELECT * FROM service_orders WHERE city = 'Recife';",
];

interface ConsoleViewOptions {
  readonly sql: string;
  readonly result: ConsoleResult | undefined;
  readonly busy: boolean;
  readonly onRun: (sql: string) => void;
  /** Keeps the text across re-renders. */
  readonly onEdit: (sql: string) => void;
  readonly onReset: () => void;
}

export function consoleView(options: ConsoleViewOptions): HTMLElement {
  const editor = h('textarea', {
    class: 'sql editor',
    attrs: { id: 'sql-editor', spellcheck: 'false', rows: '7', autocapitalize: 'off' },
  });
  editor.value = options.sql;
  editor.addEventListener('input', () => options.onEdit(editor.value));
  const run = button(t('consoleRun'), () => options.onRun(editor.value), 'primary');
  run.disabled = options.busy;
  // Ctrl/Cmd + Enter runs the query, as in most SQL tools.
  editor.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !run.disabled) {
      event.preventDefault();
      options.onRun(editor.value);
    }
  });
  const examples = EXAMPLES.map((sql, index) =>
    button(
      `${index + 1}`,
      () => {
        editor.value = sql;
        options.onEdit(sql);
        editor.focus();
      },
      'chip',
    ),
  );
  const reset = button(t('consoleReset'), options.onReset);
  reset.disabled = options.busy;

  return h(
    'article',
    { class: 'detail' },
    h('h2', {}, t('console')),
    h('p', { class: 'problem' }, t('consoleIntro')),
    h('label', { class: 'visually-hidden', attrs: { for: 'sql-editor' } }, t('console')),
    editor,
    h(
      'div',
      { class: 'actions' },
      run,
      h('span', { class: 'examples' }, `${t('consoleExamples')}:`, ...examples),
      reset,
    ),
    h(
      'div',
      { class: 'console-output', attrs: { 'aria-live': 'polite' } },
      options.result ? output(options.result) : null,
    ),
  );
}

function output(result: ConsoleResult): HTMLElement {
  if (result.error) return h('p', { class: 'error' }, t('consoleError', { message: result.error }));
  if (result.columns.length === 0)
    return h('p', { class: 'hint' }, t('consoleDone', { ms: formatMs(result.ms) }));
  const meta = t('consoleRows', { n: formatInt(result.rowCount), ms: formatMs(result.ms) });
  return h(
    'div',
    {},
    h(
      'p',
      { class: 'hint' },
      result.truncated
        ? `${meta} · ${t('consoleTruncated', { n: formatInt(result.rows.length) })}`
        : meta,
    ),
    result.plan.length > 0
      ? h(
          'div',
          { class: 'plan' },
          h('span', { class: 'label' }, t('plan')),
          ...result.plan.map((line) => h('code', {}, line)),
        )
      : null,
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        {},
        h(
          'thead',
          {},
          h('tr', {}, ...result.columns.map((c) => h('th', { attrs: { scope: 'col' } }, c))),
        ),
        h(
          'tbody',
          {},
          ...result.rows.map((row) =>
            h(
              'tr',
              {},
              ...row.map((cell) =>
                h(
                  'td',
                  { class: typeof cell === 'number' ? 'num' : '' },
                  cell === null ? 'NULL' : String(cell),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
