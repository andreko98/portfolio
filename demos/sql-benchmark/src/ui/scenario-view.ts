// Detail of one scenario: the problem, both versions side by side and, once measured, the result.

import type { ScenarioResult, VariantResult } from '../domain/protocol';
import {
  INSERT_ROWS,
  indexName,
  paginationOffset,
  type ScenarioDef,
  type VariantDef,
} from '../domain/scenarios';
import { formatFactor, formatInt, formatMegabytes, formatMs, scenarioText, t } from '../i18n';
import { button, h } from './dom';

interface ScenarioViewOptions {
  readonly def: ScenarioDef;
  readonly result: ScenarioResult | undefined;
  readonly volume: number;
  readonly busy: boolean;
  readonly onRun: () => void;
}

export function scenarioView(options: ScenarioViewOptions): HTMLElement {
  const { def, result, volume } = options;
  const offset = formatInt(paginationOffset(volume));
  const run = button(t('runOne'), options.onRun, 'primary');
  run.disabled = options.busy;

  return h(
    'article',
    { class: 'detail' },
    h('h2', {}, `${def.order}. ${scenarioText(def.id, 'title')}`),
    h('p', { class: 'problem' }, scenarioText(def.id, 'problem', { offset })),
    h('div', { class: 'actions' }, run, result ? null : h('span', { class: 'hint' }, t('runHint'))),
    result ? resultSummary(def, result) : null,
    h(
      'div',
      { class: 'versions' },
      versionCard('before', def.before, result?.before),
      versionCard('after', def.after, result?.after),
    ),
    h('p', { class: 'fix' }, h('strong', {}, `${t('whyItWorks')}: `), scenarioText(def.id, 'fix')),
  );
}

function versionCard(
  side: 'before' | 'after',
  variant: VariantDef,
  measured: VariantResult | undefined,
): HTMLElement {
  const indexes = variant.indexes.length ? variant.indexes.map(indexName).join(', ') : t('noIndex');
  const sql = variant.followUpSql
    ? `${variant.sql};\n\n-- × N\n${variant.followUpSql};`
    : variant.sql;
  return h(
    'section',
    { class: `version ${side}` },
    h('h3', {}, t(side)),
    h('pre', { class: 'sql', attrs: { tabindex: '0' } }, sql),
    h('p', { class: 'indexes' }, h('span', {}, `${t('indexes')}: `), h('code', {}, indexes)),
    measured && measured.plan.length > 0
      ? h(
          'div',
          { class: 'plan' },
          h('span', { class: 'label' }, t('plan')),
          ...measured.plan.map((line) => h('code', { class: planTone(line) }, line)),
        )
      : null,
  );
}

/** SCAN reads everything (warning); SEARCH/COVERING use an index (good). */
function planTone(line: string): string {
  const upper = line.toUpperCase();
  if (upper.includes('COVERING INDEX')) return 'good strong';
  if (upper.startsWith('SEARCH') || upper.startsWith('+')) return 'good';
  if (upper.startsWith('SCAN') || upper.includes('TEMP B-TREE')) return 'warn';
  return '';
}

function resultSummary(def: ScenarioDef, result: ScenarioResult): HTMLElement {
  const isCost = result.kind === 'cost';
  const factor = formatFactor(result.factor);
  const scale = Math.max(result.before.p50, result.after.p50);
  const barLabel = isCost ? t('insertLabel', { n: formatInt(INSERT_ROWS) }) : t('median');

  return h(
    'section',
    { class: 'result', attrs: { 'aria-label': scenarioText(def.id, 'title') } },
    h(
      'div',
      { class: 'headline' },
      // A speedup between different results is meaningless: show no factor then.
      result.identical
        ? h(
            'span',
            { class: `factor ${isCost ? 'cost' : ''}` },
            t(isCost ? 'slower' : 'faster', { n: factor }),
          )
        : h('span', { class: 'factor invalid' }, t('invalid')),
      h(
        'span',
        { class: `badge ${result.identical ? '' : 'bad'}` },
        t(result.identical ? 'same' : 'different'),
      ),
    ),
    result.identical
      ? h(
          'div',
          { class: 'bars' },
          h('span', { class: 'bars-caption' }, barLabel),
          bar('before', result.before.p50, scale),
          bar('after', result.after.p50, scale),
        )
      : null,
    result.writeCost ? writeCostFacts(result) : null,
    numbersTable(result),
  );
}

function bar(side: 'before' | 'after', value: number, scale: number): HTMLElement {
  const fill = h('span', { class: `fill ${side}` });
  // At least a sliver, so a 100× faster bar is still visible.
  fill.style.width = `${Math.max(0.8, (value / scale) * 100)}%`;
  return h(
    'div',
    { class: 'bar' },
    h('span', { class: 'bar-label' }, t(side)),
    h('span', { class: 'track' }, fill),
    h('span', { class: 'bar-value' }, formatMs(value)),
  );
}

function writeCostFacts(result: ScenarioResult): HTMLElement | null {
  const extras = result.writeCost;
  if (!extras) return null;
  return h(
    'dl',
    { class: 'facts' },
    h('dt', {}, t('createIndexes', { n: 3 })),
    h('dd', {}, formatMs(extras.createIndexMs)),
    h('dt', {}, t('dbSize')),
    h(
      'dd',
      {},
      `${formatMegabytes(extras.sizeWithoutIndexesBytes)} → ${formatMegabytes(extras.sizeWithIndexesBytes)}`,
    ),
  );
}

function numbersTable(result: ScenarioResult): HTMLElement {
  const row = (side: 'before' | 'after', v: VariantResult): HTMLElement =>
    h(
      'tr',
      {},
      h('th', { attrs: { scope: 'row' } }, t(side)),
      h('td', {}, formatMs(v.p50)),
      h('td', {}, formatMs(v.p95)),
      h('td', {}, formatMs(v.min)),
      h('td', {}, formatInt(v.rows)),
      h('td', {}, `${formatInt(v.samples)} × ${formatInt(v.batch)}`),
    );
  return h(
    'details',
    { class: 'numbers' },
    h('summary', {}, t('numbers')),
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        {},
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ...[
              t('colVariant'),
              t('colMedian'),
              t('colP95'),
              t('colMin'),
              t('colRows'),
              t('colRuns'),
            ].map((label) => h('th', { attrs: { scope: 'col' } }, label)),
          ),
        ),
        h('tbody', {}, row('before', result.before), row('after', result.after)),
      ),
    ),
  );
}
