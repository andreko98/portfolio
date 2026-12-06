// SLA Report API demo. Shows evidence.json, which the API's integration tests recorded against a real
// SQL Server (npm run verify:api). The page is static: it never calls the API.

const LOCALES = Object.freeze({ pt: 'pt-BR', en: 'en-US' });
const VERSIONS = Object.freeze(['database', 'application']);

const STRINGS = Object.freeze({
  pt: Object.freeze({
    docTitle: 'API de Relatório de SLA · evidência gravada',
    skip: 'Pular para o conteúdo',
    recorded: 'gravado',
    title: 'API de Relatório de SLA',
    subtitle:
      'API em ASP.NET Core que calcula um relatório de SLA de ordens de serviço no SQL Server via EF Core. Tudo abaixo foi gravado por testes de integração contra um SQL Server real. Esta página é estática e não chama a API.',
    exchangeTitle: 'Requisição e resposta',
    exchangeIntro:
      'Duas trocas reais capturadas por um teste de integração: o relatório de um trimestre e um período inválido, recusado como application/problem+json.',
    examples: { report: 'Relatório de um trimestre', 'validation-error': 'Período inválido' },
    request: 'Requisição',
    response: 'Resposta',
    queries: (n) =>
      n === 0 ? 'nenhuma consulta SQL enviada' : `${n} consulta${n === 1 ? '' : 's'} SQL`,
    resultTitle: 'Resultado vindo do banco',
    resultIntro: (company, from, to) =>
      `Empresa ${company}, ordens abertas de ${from} a ${to}. No prazo = concluída até o vencimento; a taxa é no prazo ÷ concluídas.`,
    columns: ['Prioridade', 'Ordens', 'Concluídas', 'No prazo', 'Atrasadas', 'Abertas', 'Taxa'],
    total: 'Total',
    compareTitle: 'Mesmo relatório, duas versões',
    compareIntro:
      'Só uma coisa muda: onde as contagens por prioridade são calculadas. As duas versões usam o mesmo filtro, leem as mesmas três colunas de WorkOrders e usam AsNoTracking. Pedido: o ano de 2026 inteiro da empresa 1.',
    metric: 'Métrica',
    versionNames: { database: 'Agregação no banco', application: 'Agregação na aplicação' },
    versionNotes: {
      database: 'O GROUP BY roda no SQL Server; a aplicação lê uma linha por prioridade.',
      application: 'O SQL Server devolve todas as ordens do período; a aplicação as conta em C#.',
    },
    metrics: ['Consultas SQL', 'Linhas lidas pela aplicação', 'SHA-256 do corpo da resposta'],
    sameBody: 'As duas versões devolveram o mesmo corpo de resposta.',
    differentBody: 'Os corpos de resposta são diferentes.',
    sqlSent: 'SQL enviado',
    parameters: 'Parâmetros',
    rowsRead: (n) => `${integer.format(n)} linha${n === 1 ? '' : 's'} lida${n === 1 ? '' : 's'}`,
    timingTitle: 'Tempos (informativo)',
    timingIntro: (warmup, samples) =>
      `Os tempos dependem da máquina e o CI não os compara. Requisição HTTP em processo (TestServer) via EF Core até o SQL Server, com leitura do corpo: ${warmup} execuções de aquecimento por versão e depois ${samples} amostras por versão em ordem alternada.`,
    timingColumns: ['Versão', 'Mediana (ms)', 'Mínimo (ms)', 'Máximo (ms)', 'Amostras'],
    measuredOn: (machine, server, edition, dotnet) =>
      `Medido em: ${machine}. SQL Server ${server} (${edition}), ${dotnet}.`,
    provenanceTitle: 'De onde vêm estes dados',
    facts: {
      recordedAt: 'Gravado em',
      sources: 'Hash das fontes',
      sourcesValue: (hash, files, root) => `${hash} (${files} arquivos em ${root})`,
      stack: 'Pacotes',
      stackValue: (ef, sqlClient, level) =>
        `EF Core ${ef}, Microsoft.Data.SqlClient ${sqlClient}, nível de compatibilidade ${level}`,
      dataset: 'Dados',
      datasetValue: (orders, companies, seed) =>
        `${orders} ordens fictícias de ${companies} empresas, semente ${seed}`,
    },
    ciNote:
      'Um job de CI separado roda os testes de novo contra o SQL Server 2025 (edição Enterprise Developer), gera este arquivo outra vez e falha se algo mudar além dos tempos e das versões de servidor e de runtime. As versões dos pacotes também são comparadas.',
    linkSource: 'Código da API',
    linkTests: 'Testes de integração',
    linkCi: 'Workflow de CI',
    linkEvidence: 'Evidência bruta (evidence.json)',
    linkWorkOrders: 'Demo de ordens de serviço: as regras de negócio em C# rodando no navegador',
    loading: 'Carregando a evidência gravada…',
    loaded: 'Evidência gravada carregada.',
    loadError: 'Não foi possível carregar evidence.json.',
  }),
  en: Object.freeze({
    docTitle: 'SLA Report API · recorded evidence',
    skip: 'Skip to content',
    recorded: 'recorded',
    title: 'SLA Report API',
    subtitle:
      'An ASP.NET Core API that computes a work-order SLA report in SQL Server through EF Core. Everything below was recorded by integration tests against a real SQL Server. This page is static and does not call the API.',
    exchangeTitle: 'Request and response',
    exchangeIntro:
      'Two real exchanges captured by an integration test: the report for one quarter and an invalid period, rejected as application/problem+json.',
    examples: { report: 'Report for one quarter', 'validation-error': 'Invalid period' },
    request: 'Request',
    response: 'Response',
    queries: (n) => (n === 0 ? 'no SQL query sent' : `${n} SQL quer${n === 1 ? 'y' : 'ies'}`),
    resultTitle: 'Result from the database',
    resultIntro: (company, from, to) =>
      `Company ${company}, orders opened from ${from} to ${to}. On time = completed by the due date; the rate is on time ÷ completed.`,
    columns: ['Priority', 'Orders', 'Completed', 'On time', 'Late', 'Open', 'Rate'],
    total: 'Total',
    compareTitle: 'Same report, two versions',
    compareIntro:
      'Only one thing changes: where the per-priority counts are computed. Both versions use the same filter, read the same three WorkOrders columns and use AsNoTracking. Request: all of 2026 for company 1.',
    metric: 'Metric',
    versionNames: { database: 'Database aggregation', application: 'Application aggregation' },
    versionNotes: {
      database: 'GROUP BY runs in SQL Server; the app reads one row per priority.',
      application: 'SQL Server returns every order in the period; the app counts them in C#.',
    },
    metrics: ['SQL queries', 'Rows read into the app', 'Response body SHA-256'],
    sameBody: 'Both versions returned the same response body.',
    differentBody: 'The response bodies differ.',
    sqlSent: 'SQL sent',
    parameters: 'Parameters',
    rowsRead: (n) => `${integer.format(n)} row${n === 1 ? '' : 's'} read`,
    timingTitle: 'Timing (informational)',
    timingIntro: (warmup, samples) =>
      `Timings depend on the machine and CI does not compare them. In-process HTTP request (TestServer) through EF Core to SQL Server, body read: ${warmup} warm-up runs per version, then ${samples} samples per version in alternating order.`,
    timingColumns: ['Version', 'Median (ms)', 'Min (ms)', 'Max (ms)', 'Samples'],
    measuredOn: (machine, server, edition, dotnet) =>
      `Measured on: ${machine}. SQL Server ${server} (${edition}), ${dotnet}.`,
    provenanceTitle: 'Where this comes from',
    facts: {
      recordedAt: 'Recorded at',
      sources: 'Source hash',
      sourcesValue: (hash, files, root) => `${hash} (${files} files under ${root})`,
      stack: 'Packages',
      stackValue: (ef, sqlClient, level) =>
        `EF Core ${ef}, Microsoft.Data.SqlClient ${sqlClient}, compatibility level ${level}`,
      dataset: 'Data',
      datasetValue: (orders, companies, seed) =>
        `${orders} fictional work orders from ${companies} companies, seed ${seed}`,
    },
    ciNote:
      'A separate CI job reruns the tests against SQL Server 2025 (Enterprise Developer edition), regenerates this file and fails if anything changes other than timings and the server and runtime versions. Package versions are compared too.',
    linkSource: 'API source code',
    linkTests: 'Integration tests',
    linkCi: 'CI workflow',
    linkEvidence: 'Raw evidence (evidence.json)',
    linkWorkOrders: 'Work orders demo: the business rules in C# running in the browser',
    loading: 'Loading the recorded evidence…',
    loaded: 'Recorded evidence loaded.',
    loadError: 'Could not load evidence.json.',
  }),
});

const lang = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'pt';
const t = STRINGS[lang];
const integer = new Intl.NumberFormat(LOCALES[lang]);
const decimal = new Intl.NumberFormat(LOCALES[lang], {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percent = new Intl.NumberFormat(LOCALES[lang], {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Creates an element; children are nodes or text (never parsed as HTML). */
function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

function row(cellTag, values, numericFrom = 1) {
  return el(
    'tr',
    {},
    ...values.map((value, index) =>
      el(
        index === 0 && cellTag === 'td' ? 'th' : cellTag,
        index === 0 && cellTag === 'td'
          ? { scope: 'row' }
          : index >= numericFrom
            ? { class: 'num' }
            : {},
        String(value),
      ),
    ),
  );
}

function applyStaticText() {
  document.documentElement.lang = LOCALES[lang];
  document.title = t.docTitle;
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const value = t[node.dataset.i18n];
    if (typeof value === 'string') node.textContent = value;
  }
  document.getElementById('workOrdersLink').href = `../work-orders/?lang=${lang}`;
}

function renderExamples(examples) {
  const container = document.getElementById('examples');
  for (const example of examples) {
    const { request, response } = example;
    container.append(
      el(
        'article',
        { class: 'card' },
        el('h3', {}, t.examples[example.name] ?? example.name),
        el('p', { class: 'label' }, t.request),
        el('pre', { class: 'code code--wrap' }, el('code', {}, `${request.method} ${request.url}`)),
        el(
          'p',
          { class: 'label' },
          `${t.response} · HTTP ${response.status} · ${response.contentType} · ${t.queries(example.sqlQueries)}`,
        ),
        el(
          'pre',
          { class: 'code code--tall', tabindex: '0' },
          el('code', {}, JSON.stringify(response.body, null, 2)),
        ),
      ),
    );
  }
}

function lineValues(label, line) {
  return [
    label,
    integer.format(line.orders),
    integer.format(line.completed),
    integer.format(line.onTime),
    integer.format(line.late),
    integer.format(line.open),
    line.onTimeRate === null ? '—' : percent.format(line.onTimeRate),
  ];
}

function renderResult(report) {
  document.getElementById('resultIntro').textContent = t.resultIntro(
    report.companyId,
    report.from,
    report.to,
  );
  document
    .getElementById('resultTable')
    .append(
      el('thead', {}, row('th', t.columns)),
      el(
        'tbody',
        {},
        ...report.byPriority.map((line) => row('td', lineValues(line.priority, line))),
      ),
      el('tfoot', {}, row('td', lineValues(t.total, report.totals))),
    );
}

function renderComparison(comparison) {
  const versions = VERSIONS.map((name) => comparison.versions.find((v) => v.aggregation === name));
  document.getElementById('compareRequest').textContent =
    `${comparison.request.method} ${comparison.request.url}`;
  document
    .getElementById('compareTable')
    .append(
      el('thead', {}, row('th', [t.metric, ...versions.map((v) => t.versionNames[v.aggregation])])),
      el(
        'tbody',
        {},
        row('td', [t.metrics[0], ...versions.map((v) => integer.format(v.queries))]),
        row('td', [t.metrics[1], ...versions.map((v) => integer.format(v.rowsReadIntoApp))]),
        row('td', [t.metrics[2], ...versions.map((v) => `${v.responseSha256.slice(0, 12)}…`)]),
      ),
    );
  document.getElementById('sameBody').textContent = comparison.sameResponseBody
    ? t.sameBody
    : t.differentBody;

  const container = document.getElementById('versions');
  for (const version of versions) {
    container.append(
      el(
        'article',
        { class: 'card' },
        el('h3', {}, t.versionNames[version.aggregation]),
        el('p', {}, t.versionNotes[version.aggregation]),
        el('p', { class: 'label' }, t.sqlSent),
        ...version.commands.flatMap((command) => [
          el('pre', { class: 'code', tabindex: '0' }, el('code', {}, command.sql)),
          el(
            'p',
            { class: 'muted small' },
            `${t.parameters}: ${command.parameters.map((p) => `${p.name} = ${p.value}`).join(', ')} · ${t.rowsRead(command.rowsRead)}`,
          ),
        ]),
      ),
    );
  }
}

function renderTiming(informational) {
  const { timing, environment } = informational;
  document.getElementById('timingIntro').textContent = t.timingIntro(
    timing.warmupRunsPerVersion,
    timing.samplesPerVersion,
  );
  document
    .getElementById('timingTable')
    .append(
      el('thead', {}, row('th', t.timingColumns)),
      el(
        'tbody',
        {},
        ...VERSIONS.map((name) =>
          row('td', [
            t.versionNames[name],
            decimal.format(timing[name].median),
            decimal.format(timing[name].min),
            decimal.format(timing[name].max),
            integer.format(timing[name].samples.length),
          ]),
        ),
      ),
    );
  document.getElementById('timingMachine').textContent = t.measuredOn(
    environment.machineLabel,
    environment.sqlServerVersion,
    environment.sqlServerEdition,
    environment.dotnet,
  );
}

function renderProvenance(evidence) {
  const { source, stack, dataset, informational } = evidence;
  const facts = [
    [t.facts.recordedAt, informational.generatedAt.replace('T', ' ').replace('Z', ' UTC')],
    [t.facts.sources, t.facts.sourcesValue(source.sha256.slice(0, 12), source.files, source.root)],
    [t.facts.stack, t.facts.stackValue(stack.efCore, stack.sqlClient, stack.compatibilityLevel)],
    [
      t.facts.dataset,
      t.facts.datasetValue(integer.format(dataset.workOrders), dataset.companies, dataset.seed),
    ],
  ];
  document
    .getElementById('provenance')
    .append(...facts.flatMap(([term, value]) => [el('dt', {}, term), el('dd', {}, value)]));
}

async function main() {
  applyStaticText();
  const status = document.getElementById('status');
  status.textContent = t.loading;
  try {
    const response = await fetch('evidence.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const evidence = await response.json();
    renderExamples(evidence.examples);
    renderResult(evidence.examples[0].response.body);
    renderComparison(evidence.comparison);
    renderTiming(evidence.informational);
    renderProvenance(evidence);
    // Shown in one step once filled, so nothing already on screen moves (no layout shift).
    document.getElementById('main').hidden = false;
    status.textContent = t.loaded;
  } catch {
    const message = el('p', { class: 'error', role: 'alert' }, t.loadError);
    document.querySelector('.site-header').append(message);
    status.textContent = '';
  }
}

main();
