/* global Chart */

const API_BASE = 'https://api.bcb.gov.br/dados/serie';
const FETCH_TIMEOUT_MS = 15000;
const MAX_FETCH_RETRIES = 2; // up to 2 retries after the first attempt
const FETCH_BACKOFF_MS = Object.freeze([600, 1500]);
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_PREFIX = 'economic-dashboard:v1';
const EXTRA_HISTORY_YEARS = 1;
const VARIATION_YEARS = 1;
const TABLE_ROWS = 12;
const DEFAULT_PERIOD = '2A';
const MAX_DAILY_WINDOW_YEARS = 10;
const PERIODS = Object.freeze({ '1A': 1, '2A': 2, '5A': 5 });
const LOCALES = Object.freeze({ pt: 'pt-BR', en: 'en-US' });
const DEFAULT_LANG = 'pt';

const COLORS = Object.freeze({
  text: '#e4eaf5',
  muted: '#8f9bb3',
  border: '#19233a',
  cyan: '#38bdf8',
  violet: '#a78bfa',
  green: '#34d399',
  amber: '#fbbf24',
  red: '#f87171',
});

const SERIES = Object.freeze({
  selic: Object.freeze({ code: 432, unit: 'pct' }),
  ipca12m: Object.freeze({ code: 13522, unit: 'pct' }),
  ipcaMonthly: Object.freeze({ code: 433, unit: 'pct' }),
  usd: Object.freeze({ code: 1, unit: 'currency' }),
  eur: Object.freeze({ code: 21619, unit: 'currency' }),
  unemployment: Object.freeze({ code: 24369, unit: 'pct' }),
});

const STRINGS = Object.freeze({
  pt: Object.freeze({
    title: 'Painel Econômico do Brasil',
    subtitle: 'Indicadores macroeconômicos oficiais do Brasil em tempo quase real.',
    skipToContent: 'Pular para o conteúdo',
    periodLabel: 'Período',
    period1: '1A',
    period2: '2A',
    period5: '5A',
    kpisTitle: 'Indicadores-chave',
    chartsTitle: 'Gráficos',
    viewData: 'Ver dados',
    sourceLabel: 'Fonte: Banco Central do Brasil (SGS)',
    lastUpdateLabel: 'Última atualização:',
    kpiSelic: 'Selic',
    kpiIpca12m: 'IPCA 12m',
    kpiRealRate: 'Juro real',
    kpiUsd: 'Dólar',
    kpiEur: 'Euro',
    kpiUnemployment: 'Desemprego',
    realRateLegend: 'Selic ajustada pela inflação (IPCA 12m): ((1+Selic)/(1+IPCA12m)−1)×100.',
    referenceLabel: 'Referência',
    variationLabel: 'vs. 12 meses',
    noVariation: 'sem dados há 12m',
    unitPct: '%',
    unitPp: 'p.p.',
    errorTitle: 'Não foi possível carregar os dados.',
    errorSafe: 'Tente novamente em instantes.',
    retry: 'Tentar novamente',
    chartSelicIpcaTitle: 'Selic × IPCA 12m',
    chartSelicIpcaSubtitle: 'Juros básicos vs. inflação acumulada em 12 meses.',
    chartCurrenciesTitle: 'Dólar e Euro',
    chartCurrenciesSubtitle: 'Cotação de venda (R$) por dia útil.',
    chartIpcaMonthlyTitle: 'IPCA mensal',
    chartIpcaMonthlySubtitle: 'Variação mensal; meses negativos em vermelho.',
    chartUnemploymentTitle: 'Desemprego',
    chartUnemploymentSubtitle: 'Taxa de desocupação (PNAD Contínua, trimestre móvel).',
    colDate: 'Data',
    colValue: 'Valor',
    ariaSelicIpca: 'Gráfico Selic versus IPCA 12m',
    ariaCurrencies: 'Gráfico Dólar e Euro',
    ariaIpcaMonthly: 'Gráfico IPCA mensal',
    ariaUnemployment: 'Gráfico Desemprego',
    statusLoaded: 'Dados atualizados.',
    statusLoading: 'Carregando dados.',
    statusError: 'Falha ao carregar dados.',
    canvasSelicLabel: 'Selic',
    canvasIpcaLabel: 'IPCA 12m',
    canvasUsdLabel: 'Dólar',
    canvasEurLabel: 'Euro',
    canvasIpcaMonthlyLabel: 'IPCA mensal',
    canvasUnemploymentLabel: 'Desemprego',
  }),
  en: Object.freeze({
    title: 'Brazil Economic Dashboard',
    subtitle: 'Official Brazilian macroeconomic indicators, near real time.',
    skipToContent: 'Skip to content',
    periodLabel: 'Period',
    period1: '1Y',
    period2: '2Y',
    period5: '5Y',
    kpisTitle: 'Key indicators',
    chartsTitle: 'Charts',
    viewData: 'View data',
    sourceLabel: 'Source: Central Bank of Brazil (SGS)',
    lastUpdateLabel: 'Last updated:',
    kpiSelic: 'Selic',
    kpiIpca12m: 'IPCA 12m',
    kpiRealRate: 'Real rate',
    kpiUsd: 'Dollar',
    kpiEur: 'Euro',
    kpiUnemployment: 'Unemployment',
    realRateLegend: 'Selic adjusted for inflation (IPCA 12m): ((1+Selic)/(1+IPCA12m)−1)×100.',
    referenceLabel: 'Reference',
    variationLabel: 'vs. 12 months',
    noVariation: 'no data 12m ago',
    unitPct: '%',
    unitPp: 'pp',
    errorTitle: 'Could not load data.',
    errorSafe: 'Please try again shortly.',
    retry: 'Try again',
    chartSelicIpcaTitle: 'Selic × IPCA 12m',
    chartSelicIpcaSubtitle: 'Benchmark rate vs. 12-month accumulated inflation.',
    chartCurrenciesTitle: 'Dollar & Euro',
    chartCurrenciesSubtitle: 'Selling rate (R$) per business day.',
    chartIpcaMonthlyTitle: 'Monthly IPCA',
    chartIpcaMonthlySubtitle: 'Monthly change; negative months in red.',
    chartUnemploymentTitle: 'Unemployment',
    chartUnemploymentSubtitle: 'Unemployment rate (PNAD Contínuous, 3-month moving).',
    colDate: 'Date',
    colValue: 'Value',
    ariaSelicIpca: 'Selic versus IPCA 12m chart',
    ariaCurrencies: 'Dollar and Euro chart',
    ariaIpcaMonthly: 'Monthly IPCA chart',
    ariaUnemployment: 'Unemployment chart',
    statusLoaded: 'Data updated.',
    statusLoading: 'Loading data.',
    statusError: 'Failed to load data.',
    canvasSelicLabel: 'Selic',
    canvasIpcaLabel: 'IPCA 12m',
    canvasUsdLabel: 'Dollar',
    canvasEurLabel: 'Euro',
    canvasIpcaMonthlyLabel: 'Monthly IPCA',
    canvasUnemploymentLabel: 'Unemployment',
  }),
});

const dom = {
  periodGroup: document.getElementById('periodGroup'),
  kpisGrid: document.getElementById('kpisGrid'),
  lastUpdate: document.getElementById('lastUpdate'),
  srStatus: document.getElementById('srStatus'),
};

const chartCanvasIds = [
  'chartSelicIpca',
  'chartCurrencies',
  'chartIpcaMonthly',
  'chartUnemployment',
];
const WIDE_TICKS = 6;
const NARROW_TICKS = 4;
const AUTO_SKIP_PADDING = 12;
const NARROW_QUERY = '(max-width: 520px)';
const SERIES_KEYS = Object.keys(SERIES);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
  lang: DEFAULT_LANG,
  period: DEFAULT_PERIOD,
  series: {},
  charts: new Map(),
  renderToken: 0,
};

function t(key) {
  const dict = STRINGS[state.lang] ?? STRINGS[DEFAULT_LANG];
  return dict[key] ?? STRINGS[DEFAULT_LANG][key] ?? key;
}

function detectLang() {
  const value = (new URLSearchParams(window.location.search).get('lang') ?? '').toLowerCase();
  return value === 'en' ? 'en' : DEFAULT_LANG;
}

function applyLanguage() {
  document.documentElement.setAttribute('lang', state.lang);
  document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (!key) return;
    el.textContent = t(key);
    if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-label', t(key));
  });
}

function locale() {
  return LOCALES[state.lang] ?? LOCALES[DEFAULT_LANG];
}

function formatNumber(value, options = {}) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale(), { maximumFractionDigits: 2, ...options }).format(value);
}

function formatPercent(value) {
  return `${formatNumber(value)} ${t('unitPct')}`;
}

function formatCurrency(value, extra = {}) {
  return new Intl.NumberFormat(locale(), {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...extra,
  }).format(value);
}

function formatDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function formatDateTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatAxisDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale(), { month: 'short', year: '2-digit' }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatBRDate(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function parseBRDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day)
    return null;
  return date;
}

function addYears(date, years) {
  const copy = new Date(date.getTime());
  copy.setFullYear(copy.getFullYear() + years);
  return copy;
}

function addDays(date, days) {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function firstOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function periodYears(periodKey) {
  return PERIODS[periodKey] ?? PERIODS[DEFAULT_PERIOD];
}

function normalizeSeries(raw) {
  if (!Array.isArray(raw)) return [];
  const today = startOfToday().getTime();
  const points = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const date = parseBRDate(item.data);
    const value = Number.parseFloat(item.valor);
    if (!date || !Number.isFinite(value)) continue;
    if (date.getTime() > today) continue;
    points.push({ date, value });
  }
  points.sort((a, b) => a.date.getTime() - b.date.getTime());
  return points;
}

function currentValue(points) {
  return points.length > 0 ? points[points.length - 1].value : null;
}

function referenceDate(points) {
  return points.length > 0 ? points[points.length - 1].date : null;
}

function valueAtOrBefore(points, targetMs, excludeAtOrAfterMs = null) {
  let found = null;
  for (const point of points) {
    const time = point.date.getTime();
    if (time > targetMs) break;
    if (excludeAtOrAfterMs !== null && time >= excludeAtOrAfterMs) break;
    found = point.value;
  }
  return found;
}

function value12mAgo(points) {
  const ref = referenceDate(points);
  if (!ref) return null;
  return valueAtOrBefore(points, addYears(ref, -VARIATION_YEARS).getTime(), ref.getTime());
}

function computeRealRate(selic, ipca12m) {
  if (!Number.isFinite(selic) || !Number.isFinite(ipca12m)) return null;
  return ((1 + selic / 100) / (1 + ipca12m / 100) - 1) * 100;
}

function realRateAt(pointsSelic, pointsIpca, dateMs) {
  return computeRealRate(valueAtOrBefore(pointsSelic, dateMs), valueAtOrBefore(pointsIpca, dateMs));
}

function cacheKey(code, periodKey) {
  return `${CACHE_PREFIX}:${code}:${periodKey}`;
}

function readCache(key, allowExpired) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.points) || typeof parsed.savedAt !== 'number') return null;
    if (!allowExpired && Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    const points = parsed.points
      .filter((p) => p && typeof p.t === 'number' && typeof p.v === 'number')
      .map((p) => ({ date: new Date(p.t), value: p.v }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    return { points, savedAt: parsed.savedAt };
  } catch (error) {
    console.warn('cache read failed', error);
    return null;
  }
}

function writeCache(key, points) {
  try {
    window.localStorage.setItem(
      key,
      JSON.stringify({
        savedAt: Date.now(),
        points: points.map((p) => ({ t: p.date.getTime(), v: p.value })),
      }),
    );
  } catch (error) {
    console.warn('cache write failed', error);
  }
}

async function fetchSeries(code, periodKey, force) {
  const key = cacheKey(code, periodKey);
  if (!force) {
    const cached = readCache(key, false);
    if (cached) return { points: cached.points, savedAt: cached.savedAt };
  }
  const today = startOfToday();
  const years = Math.min(periodYears(periodKey) + EXTRA_HISTORY_YEARS, MAX_DAILY_WINDOW_YEARS);
  let dataInicial = firstOfMonth(addYears(today, -years));
  let lastError = null;
  for (let attempt = 0; attempt <= MAX_FETCH_RETRIES; attempt += 1) {
    try {
      const url = `${API_BASE}/bcdata.sgs.${code}/dados?formato=json&dataInicial=${formatBRDate(
        dataInicial,
      )}&dataFinal=${formatBRDate(today)}`;
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      let text;
      try {
        // The timeout covers reading the body too, not just the headers.
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`); // incl. 304
        text = await response.text();
      } finally {
        window.clearTimeout(timer);
      }
      if (!text.trim()) throw new Error('empty body');
      const raw = JSON.parse(text); // invalid JSON -> throw
      if (!Array.isArray(raw)) throw new Error('unexpected payload');
      const points = normalizeSeries(raw);
      const savedAt = Date.now();
      writeCache(key, points);
      return { points, savedAt };
    } catch (error) {
      lastError = error;
      console.warn(`series ${code} attempt ${attempt + 1} failed`, error);
      if (attempt === MAX_FETCH_RETRIES) break;
      await sleep(FETCH_BACKOFF_MS[attempt] ?? FETCH_BACKOFF_MS[FETCH_BACKOFF_MS.length - 1]);
      dataInicial = addDays(dataInicial, -1); // different URL for next attempt
    }
  }
  // The API is flaky at times: an expired copy beats an error card.
  const stale = readCache(key, true);
  if (stale && stale.points.length > 0) {
    console.warn(`series ${code}: using expired cache after failed fetch`);
    return stale;
  }
  throw lastError ?? new Error('fetch failed');
}

async function loadSeries(key, force = false) {
  const previous = state.series[key];
  const period = state.period;
  state.series[key] = { status: 'loading', points: previous?.points ?? [] };
  try {
    const result = await fetchSeries(SERIES[key].code, period, force);
    // The visitor switched period while this request was in flight: keep the newer data.
    if (period !== state.period) return false;
    state.series[key] = { status: 'success', points: result.points, savedAt: result.savedAt };
    return true;
  } catch (error) {
    console.warn(`failed to load series ${key}`, error);
    if (period !== state.period) return false;
    state.series[key] = { status: 'error', points: [] };
    return false;
  }
}

function seriesPoints(key) {
  const entry = state.series[key];
  return entry && entry.status === 'success' ? entry.points : [];
}

function seriesFailed(key) {
  return state.series[key]?.status === 'error';
}

function chartWrapId(canvasId) {
  return `wrap${canvasId.charAt(0).toUpperCase()}${canvasId.slice(1)}`;
}

function announce(message) {
  if (dom.srStatus) dom.srStatus.textContent = message;
}

function renderLoadingSkeleton() {
  dom.kpisGrid.innerHTML = Array.from(
    { length: SERIES_KEYS.length },
    () =>
      `<article class="card kpi-card"><div class="skeleton skeleton-block"></div><div class="skeleton skeleton-block"></div></article>`,
  ).join('');
  for (const id of chartCanvasIds) {
    const wrap = document.getElementById(chartWrapId(id));
    if (wrap)
      wrap.innerHTML = '<div class="skeleton skeleton-block tall" aria-hidden="true"></div>';
    destroyChart(id);
  }
  announce(t('statusLoading'));
}

function renderErrorState(container, onRetry) {
  if (!container) return;
  container.innerHTML = `<div class="state-message" role="alert"><span>${escapeHtml(`${t('errorTitle')} ${t('errorSafe')}`)}</span><button type="button" class="retry-btn">${t('retry')}</button></div>`;
  container.querySelector('.retry-btn')?.addEventListener('click', onRetry);
}

function renderVariation(current, previous, unit) {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) {
    return `<span class="variation-flat"><span class="variation-arrow">–</span> ${t('noVariation')}</span>`;
  }
  const diff = current - previous;
  const [cls, arrow] =
    diff > 0 ? ['variation-up', '▲'] : diff < 0 ? ['variation-down', '▼'] : ['variation-flat', '■'];
  const text =
    unit === 'currency'
      ? formatCurrency(diff, { signDisplay: 'exceptZero' })
      : `${diff > 0 ? '+' : diff < 0 ? '-' : ''}${formatNumber(Math.abs(diff))} ${t('unitPp')}`;
  return `<span class="${cls}"><span class="variation-arrow" aria-hidden="true">${arrow}</span> ${text} <span class="kpi-meta">${t('variationLabel')}</span></span>`;
}

function renderKpi(card) {
  const { seriesKeys, labelKey, unit, legendKey, compute, retryKeys } = card;
  const title = t(labelKey);
  if (seriesKeys.some((k) => seriesFailed(k))) {
    return `<article class="card kpi-card"><h3>${title}</h3><div class="state-message" role="alert"><span>${t('errorTitle')}</span><button type="button" class="retry-btn" data-retry="${escapeHtml(retryKeys.join(','))}">${t('retry')}</button></div></article>`;
  }
  const data = compute();
  const unitHtml = unit === 'currency' ? '' : ` <span class="kpi-unit">${t('unitPct')}</span>`;
  const valueText =
    data.current == null
      ? '—'
      : unit === 'currency'
        ? formatCurrency(data.current)
        : formatNumber(data.current, { maximumFractionDigits: 2 });
  const legend = legendKey ? `<p class="kpi-legend">${t(legendKey)}</p>` : '';
  const help = legendKey ? ` <span class="help" title="${t(legendKey)}">?</span>` : '';
  return `<article class="card kpi-card"><h3>${title}${help}</h3><div class="kpi-value num">${valueText}${unitHtml}</div><p class="kpi-meta">${t('referenceLabel')}: <span class="num">${data.referenceDate ? formatDate(data.referenceDate) : '—'}</span></p><p class="kpi-variation">${renderVariation(data.current, data.previous, unit)}</p>${legend}</article>`;
}

function kpiFromSeries(key) {
  const points = seriesPoints(key);
  return {
    current: currentValue(points),
    previous: value12mAgo(points),
    referenceDate: referenceDate(points),
  };
}

function kpiDefinitions() {
  const selic = seriesPoints('selic');
  const ipca12m = seriesPoints('ipca12m');
  const ipcaRef = referenceDate(ipca12m);
  const selicRef = referenceDate(selic);
  const realPrev = ipcaRef
    ? realRateAt(selic, ipca12m, addYears(ipcaRef, -VARIATION_YEARS).getTime())
    : null;
  const realReference =
    selicRef && ipcaRef ? (selicRef > ipcaRef ? selicRef : ipcaRef) : (selicRef ?? ipcaRef);
  const single = (key, labelKey, unit) => ({
    seriesKeys: [key],
    labelKey,
    unit,
    retryKeys: [key],
    compute: () => kpiFromSeries(key),
  });
  return [
    single('selic', 'kpiSelic', 'pct'),
    single('ipca12m', 'kpiIpca12m', 'pct'),
    {
      seriesKeys: ['selic', 'ipca12m'],
      labelKey: 'kpiRealRate',
      unit: 'pct',
      legendKey: 'realRateLegend',
      retryKeys: ['selic', 'ipca12m'],
      compute: () => ({
        current: computeRealRate(currentValue(selic), currentValue(ipca12m)),
        previous: realPrev,
        referenceDate: realReference,
      }),
    },
    single('usd', 'kpiUsd', 'currency'),
    single('eur', 'kpiEur', 'currency'),
    single('unemployment', 'kpiUnemployment', 'pct'),
  ];
}

function renderKpis() {
  dom.kpisGrid.innerHTML = kpiDefinitions()
    .map((card) => renderKpi(card))
    .join('');
  dom.kpisGrid.querySelectorAll('[data-retry]').forEach((button) => {
    button.addEventListener('click', () =>
      retrySeries((button.getAttribute('data-retry') ?? '').split(',').filter(Boolean)),
    );
  });
}

function chartAnimationsEnabled() {
  return !reducedMotion.matches;
}

function ticksLimit() {
  return window.matchMedia(NARROW_QUERY).matches ? NARROW_TICKS : WIDE_TICKS;
}

function chartBaseOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: chartAnimationsEnabled(),
    transitions: { active: { animation: { duration: chartAnimationsEnabled() ? 200 : 0 } } },
    color: COLORS.text,
    borderColor: COLORS.border,
    plugins: {
      legend: { labels: { color: COLORS.text, usePointStyle: true } },
      tooltip: { mode: 'index', intersect: false },
    },
    scales: {
      x: {
        type: 'category',
        ticks: {
          color: COLORS.muted,
          maxRotation: 0,
          minRotation: 0,
          autoSkip: true,
          autoSkipPadding: AUTO_SKIP_PADDING,
          maxTicksLimit: ticksLimit(),
        },
        grid: { color: COLORS.border },
      },
      y: { ticks: { color: COLORS.muted }, grid: { color: COLORS.border } },
    },
  };
}

function destroyChart(canvasId) {
  const existing = state.charts.get(canvasId);
  if (existing) {
    existing.destroy();
    state.charts.delete(canvasId);
  }
}

function mountChart(canvasId, config) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);
  const context = canvas.getContext('2d');
  if (!context) return;
  state.charts.set(canvasId, new Chart(context, config));
}

function resetChartContainer(canvasId, ariaLabel) {
  const wrap = document.getElementById(chartWrapId(canvasId));
  if (!wrap) return;
  destroyChart(canvasId);
  wrap.innerHTML = `<canvas id="${escapeHtml(canvasId)}" role="img" aria-label="${escapeHtml(ariaLabel)}"></canvas>`;
}

function renderChartError(canvasId, onRetry) {
  const wrap = document.getElementById(chartWrapId(canvasId));
  destroyChart(canvasId);
  renderErrorState(wrap, onRetry);
}

function withinPeriod(points, periodKey) {
  const cutoff = addYears(startOfToday(), -periodYears(periodKey)).getTime();
  return points.filter((p) => p.date.getTime() >= cutoff);
}

function unionTimes(...seriesList) {
  const set = new Set();
  for (const list of seriesList) for (const p of list) set.add(p.date.getTime());
  return [...set].sort((a, b) => a - b);
}

function alignValues(points, times) {
  const sorted = [...points].sort((a, b) => a.date.getTime() - b.date.getTime());
  return times.map((ms) => valueAtOrBefore(sorted, ms));
}

function axisLabels(times) {
  return times.map((ms) => formatAxisDate(new Date(ms)));
}

function summaryText(points, label) {
  const ref = referenceDate(points);
  return `${label} ${formatNumber(currentValue(points))}${ref ? `, ${formatDate(ref)}` : ''}`.trim();
}

function renderTable(tableId, points, unit, extraSeries = []) {
  const container = document.getElementById(tableId);
  if (!container) return;
  const series = [{ points, unit }, ...extraSeries];
  if (series.every((item) => item.points.length === 0)) {
    container.innerHTML = `<p class="kpi-meta">${t('errorSafe')}</p>`;
    return;
  }
  container.innerHTML = series
    .map((item) => tableHtml(item.points, item.unit, item.caption))
    .join('');
}

function tableHtml(points, unit, caption) {
  const recent = points.slice(-TABLE_ROWS).reverse();
  const captionHtml = caption ? `<caption>${escapeHtml(caption)}</caption>` : '';
  const rows = recent
    .map((p) => {
      const cls = p.value < 0 ? 'value-negative' : p.value > 0 ? 'value-positive' : '';
      const valueText = unit === 'currency' ? formatCurrency(p.value) : formatPercent(p.value);
      return `<tr><td class="num">${formatDate(p.date)}</td><td class="num ${cls}">${valueText}</td></tr>`;
    })
    .join('');
  return `<table>${captionHtml}<thead><tr><th class="num">${t('colDate')}</th><th class="num">${escapeHtml(
    t('colValue'),
  )}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function lineDataset(label, data, color, extra = {}) {
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: color,
    pointRadius: 0,
    borderWidth: 2,
    spanGaps: true,
    ...extra,
  };
}

function renderChartSelicIpca() {
  const canvasId = 'chartSelicIpca';
  const tableId = 'tableChartSelicIpca';
  if (seriesFailed('selic') || seriesFailed('ipca12m')) {
    renderChartError(canvasId, () => retrySeries(['selic', 'ipca12m']));
    renderTable(tableId, [], 'pct');
    return;
  }
  const selic = withinPeriod(seriesPoints('selic'), state.period);
  const ipca = withinPeriod(seriesPoints('ipca12m'), state.period);
  const times = unionTimes(selic, ipca);
  resetChartContainer(
    canvasId,
    `${t('ariaSelicIpca')}: ${summaryText(selic, t('canvasSelicLabel'))}; ${summaryText(ipca, t('canvasIpcaLabel'))}`,
  );
  mountChart(canvasId, {
    type: 'line',
    data: {
      labels: axisLabels(times),
      datasets: [
        lineDataset(t('canvasSelicLabel'), alignValues(selic, times), COLORS.cyan, {
          stepped: true,
        }),
        lineDataset(t('canvasIpcaLabel'), alignValues(ipca, times), COLORS.violet),
      ],
    },
    options: chartBaseOptions(),
  });
  renderTable(tableId, [], 'pct', [
    { points: selic, unit: 'pct', caption: t('canvasSelicLabel') },
    { points: ipca, unit: 'pct', caption: t('canvasIpcaLabel') },
  ]);
}

function renderChartCurrencies() {
  const canvasId = 'chartCurrencies';
  const tableId = 'tableChartCurrencies';
  if (seriesFailed('usd') || seriesFailed('eur')) {
    renderChartError(canvasId, () => retrySeries(['usd', 'eur']));
    renderTable(tableId, [], 'currency');
    return;
  }
  const usd = withinPeriod(seriesPoints('usd'), state.period);
  const eur = withinPeriod(seriesPoints('eur'), state.period);
  const times = unionTimes(usd, eur);
  resetChartContainer(
    canvasId,
    `${t('ariaCurrencies')}: ${summaryText(usd, t('canvasUsdLabel'))}; ${summaryText(eur, t('canvasEurLabel'))}`,
  );
  mountChart(canvasId, {
    type: 'line',
    data: {
      labels: axisLabels(times),
      datasets: [
        lineDataset(t('canvasUsdLabel'), alignValues(usd, times), COLORS.amber),
        lineDataset(t('canvasEurLabel'), alignValues(eur, times), COLORS.green),
      ],
    },
    options: chartBaseOptions(),
  });
  renderTable(tableId, [], 'currency', [
    { points: usd, unit: 'currency', caption: t('canvasUsdLabel') },
    { points: eur, unit: 'currency', caption: t('canvasEurLabel') },
  ]);
}

function renderChartIpcaMonthly() {
  const canvasId = 'chartIpcaMonthly';
  const tableId = 'tableChartIpcaMonthly';
  if (seriesFailed('ipcaMonthly')) {
    renderChartError(canvasId, () => retrySeries(['ipcaMonthly']));
    renderTable(tableId, [], 'pct');
    return;
  }
  const points = withinPeriod(seriesPoints('ipcaMonthly'), state.period);
  const colors = points.map((p) => (p.value < 0 ? COLORS.red : COLORS.cyan));
  resetChartContainer(
    canvasId,
    `${t('ariaIpcaMonthly')}: ${summaryText(points, t('canvasIpcaMonthlyLabel'))}`,
  );
  mountChart(canvasId, {
    type: 'bar',
    data: {
      labels: points.map((p) => formatAxisDate(p.date)),
      datasets: [
        {
          label: t('canvasIpcaMonthlyLabel'),
          data: points.map((p) => p.value),
          backgroundColor: colors,
          borderColor: colors,
          borderWidth: 0,
        },
      ],
    },
    options: chartBaseOptions(),
  });
  renderTable(tableId, points, 'pct');
}

function renderChartUnemployment() {
  const canvasId = 'chartUnemployment';
  const tableId = 'tableChartUnemployment';
  if (seriesFailed('unemployment')) {
    renderChartError(canvasId, () => retrySeries(['unemployment']));
    renderTable(tableId, [], 'pct');
    return;
  }
  const points = withinPeriod(seriesPoints('unemployment'), state.period);
  resetChartContainer(
    canvasId,
    `${t('ariaUnemployment')}: ${summaryText(points, t('canvasUnemploymentLabel'))}`,
  );
  mountChart(canvasId, {
    type: 'line',
    data: {
      labels: points.map((p) => formatAxisDate(p.date)),
      datasets: [
        {
          label: t('canvasUnemploymentLabel'),
          data: points.map((p) => p.value),
          borderColor: COLORS.violet,
          backgroundColor: 'rgba(167, 139, 250, 0.15)',
          fill: true,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    },
    options: chartBaseOptions(),
  });
  renderTable(tableId, points, 'pct');
}

function renderCharts() {
  renderChartSelicIpca();
  renderChartCurrencies();
  renderChartIpcaMonthly();
  renderChartUnemployment();
}

function render() {
  renderKpis();
  renderCharts();
  updateLastUpdate();
}

function updateLastUpdate() {
  const times = Object.values(state.series)
    .filter((s) => s && s.status === 'success' && typeof s.savedAt === 'number')
    .map((s) => s.savedAt);
  if (dom.lastUpdate)
    dom.lastUpdate.textContent = formatDateTime(
      times.length ? new Date(Math.max(...times)) : new Date(),
    );
}

async function retrySeries(keys) {
  const list = keys.filter((k) => SERIES[k]);
  await Promise.allSettled(list.map((key) => loadSeries(key, true)));
  render();
  announce(t('statusLoaded'));
}

async function loadAll() {
  const token = ++state.renderToken;
  renderLoadingSkeleton();
  await Promise.allSettled(SERIES_KEYS.map((key) => loadSeries(key, false)));
  if (token !== state.renderToken) return;
  render();
  announce(SERIES_KEYS.some((key) => seriesFailed(key)) ? t('statusError') : t('statusLoaded'));
}

async function setPeriod(periodKey) {
  if (!PERIODS[periodKey] || periodKey === state.period) return;
  state.period = periodKey;
  for (const id of chartCanvasIds) destroyChart(id);
  syncPeriodButtons();
  await loadAll();
}

function syncPeriodButtons() {
  dom.periodGroup.querySelectorAll('.period-btn').forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String(button.getAttribute('data-period') === state.period),
    );
  });
}

function init() {
  state.lang = detectLang();
  applyLanguage();
  dom.periodGroup.addEventListener('click', (event) => {
    const button = event.target.closest('.period-btn');
    const period = button?.getAttribute('data-period');
    if (period) void setPeriod(period);
  });
  reducedMotion.addEventListener?.('change', () => renderCharts());
  window.matchMedia(NARROW_QUERY).addEventListener?.('change', () => renderCharts());
  syncPeriodButtons();
  void loadAll();
}

init();
