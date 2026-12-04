// Table with every measured scenario; each name opens its detail.

import type { ScenarioResult } from '../domain/protocol';
import { SCENARIOS, type ScenarioId } from '../domain/scenarios';
import { formatFactor, formatMs, scenarioText, t } from '../i18n';
import { button, h } from './dom';

export function summaryView(
  results: ReadonlyMap<ScenarioId, ScenarioResult>,
  onOpen: (id: ScenarioId) => void,
): HTMLElement {
  const measured = SCENARIOS.filter((def) => results.has(def.id));
  if (measured.length === 0) {
    return h(
      'article',
      { class: 'detail' },
      h('h2', {}, t('summary')),
      h('p', { class: 'hint' }, t('summaryEmpty')),
    );
  }
  const rows = measured.map((def) => {
    const result = results.get(def.id) as ScenarioResult;
    const factor = formatFactor(result.factor);
    return h(
      'tr',
      {},
      h(
        'th',
        { attrs: { scope: 'row' } },
        button(`${def.order}. ${scenarioText(def.id, 'title')}`, () => onOpen(def.id), 'link'),
      ),
      h('td', {}, formatMs(result.before.p50)),
      h('td', {}, formatMs(result.after.p50)),
      result.identical
        ? h(
            'td',
            { class: result.kind === 'cost' ? 'cost' : 'gain' },
            t(result.kind === 'cost' ? 'slower' : 'faster', { n: factor }),
          )
        : h('td', { class: 'invalid' }, t('invalid')),
      h('td', { class: result.identical ? 'gain' : 'cost' }, result.identical ? '✓' : '✗'),
    );
  });
  return h(
    'article',
    { class: 'detail' },
    h('h2', {}, t('summary')),
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'summary' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ...[t('colScenario'), t('before'), t('after'), t('colDifference'), t('colSame')].map(
              (label) => h('th', { attrs: { scope: 'col' } }, label),
            ),
          ),
        ),
        h('tbody', {}, ...rows),
      ),
    ),
  );
}
