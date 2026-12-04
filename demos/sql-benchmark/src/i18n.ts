// UI texts (PT/EN) and number formatting. SQL is never translated.

import type { ScenarioId } from './domain/scenarios';

export type Lang = 'pt' | 'en';

const PT = {
  title: 'Benchmark SQL',
  subtitle:
    'SQLite rodando no seu navegador: veja, medido agora, quanto um índice ou uma consulta bem escrita economiza.',
  volume: 'Volume de dados',
  volumeOption: '{n} OS',
  note250k: '250 mil linhas usam mais memória e demoram mais em celulares.',
  runAll: 'Rodar todos',
  runOne: 'Rodar comparação',
  cancel: 'Cancelar',
  retry: 'Tentar de novo',
  scenarios: 'Cenários',
  summary: 'Resumo',
  console: 'Console SQL',
  statusLoading: 'Carregando o SQLite…',
  statusGenerating: 'Gerando {n} ordens de serviço… {pct}%',
  statusReady: '{n} ordens de serviço fictícias, geradas em {ms}',
  statusRunning: 'Medindo {i} de {total}: {title}…',
  statusError: 'Algo deu errado: {message}',
  before: 'Antes',
  after: 'Depois',
  indexes: 'Índices',
  noIndex: 'nenhum',
  plan: 'Plano de execução',
  runHint: 'Rode a comparação para medir as duas versões no seu dispositivo.',
  faster: '{n}× mais rápido',
  slower: '{n}× mais lento para inserir',
  same: 'Mesmo resultado ✓',
  different: 'Resultados diferentes ✗',
  invalid: 'Comparação inválida',
  median: 'mediana',
  numbers: 'Ver números',
  colVariant: 'Versão',
  colMedian: 'Mediana',
  colP95: 'P95',
  colMin: 'Mínimo',
  colRows: 'Linhas',
  colRuns: 'Execuções',
  insertLabel: 'Inserir {n} ordens',
  createIndexes: 'Criar os {n} índices',
  dbSize: 'Tamanho do banco',
  whyItWorks: 'Por que funciona',
  honest:
    'Tempos medidos agora, no seu dispositivo; variam a cada execução. SQLite não é SQL Server, mas índices, consultas sargáveis, paginação por cursor, N+1 e índices de cobertura funcionam do mesmo jeito.',
  summaryEmpty: 'Rode os cenários para ver o resumo.',
  colScenario: 'Cenário',
  colDifference: 'Diferença',
  colSame: 'Mesmo resultado',
  consoleIntro:
    'Consulte o mesmo banco (tabelas service_orders, customers e technicians). Até 200 linhas são exibidas.',
  consoleRun: 'Executar',
  consoleExamples: 'Exemplos',
  consoleReset: 'Recriar dados',
  consoleRows: '{n} linhas em {ms}',
  consoleTruncated: 'mostrando as primeiras {n}',
  consoleError: 'Erro do SQLite: {message}',
  consoleDone: 'Comando executado em {ms}',
  'customer.title': 'Busca por cliente',
  'customer.problem':
    'Sem índice, achar as ordens de um cliente obriga o banco a ler a tabela inteira.',
  'customer.fix': 'Com um índice em customer_id, o banco vai direto às linhas daquele cliente.',
  'composite.title': 'Filtro + ordenação',
  'composite.problem':
    'Filtrar por status e cidade e ordenar por data: sem índice, o banco lê tudo e ainda ordena o resultado.',
  'composite.fix':
    'O índice (status, city, created_at) entrega as linhas já filtradas e na ordem certa, sem ordenar nada. A ordem das colunas importa: igualdades primeiro, ordenação por último.',
  'nonSargable.title': 'Função na coluna',
  'nonSargable.problem':
    'strftime(created_at) esconde a coluna do índice: mesmo com o índice criado, o banco lê a tabela toda.',
  'nonSargable.fix':
    'Comparar a própria coluna com um intervalo de datas deixa o banco usar o índice e ler só o mês pedido.',
  'pagination.title': 'Paginação profunda',
  'pagination.problem':
    'Com OFFSET {offset}, o banco percorre e descarta {offset} linhas para devolver 50, mesmo com índice.',
  'pagination.fix':
    'A paginação por cursor (keyset) continua de onde a página anterior parou: o custo não cresce com o número da página.',
  'nPlusOne.title': 'N+1 consultas',
  'nPlusOne.problem':
    'Buscar 200 ordens e depois o nome de cada cliente em uma consulta separada: 201 idas ao banco. É o erro clássico de ORM.',
  'nPlusOne.fix': 'Um JOIN traz as ordens e os nomes em uma única consulta.',
  'covering.title': 'Índice de cobertura',
  'covering.problem':
    'Totais do mês por técnico: o índice em created_at acha as linhas, mas o banco ainda lê cada uma delas na tabela.',
  'covering.fix':
    'Um índice com todas as colunas da consulta responde sozinho, sem tocar a tabela (COVERING INDEX).',
  'writeCost.title': 'O custo dos índices',
  'writeCost.problem':
    'Índices aceleram leituras, mas cada INSERT também precisa atualizá-los, e eles ocupam espaço.',
  'writeCost.fix':
    'Crie os índices que suas consultas realmente usam. Índice sobrando é custo sem retorno.',
};

type Key = keyof typeof PT;

const EN: Record<Key, string> = {
  title: 'SQL Benchmark',
  subtitle:
    'SQLite running in your browser: see, measured right now, how much an index or a well-written query saves.',
  volume: 'Data volume',
  volumeOption: '{n} orders',
  note250k: '250 thousand rows use more memory and take longer on phones.',
  runAll: 'Run all',
  runOne: 'Run comparison',
  cancel: 'Cancel',
  retry: 'Try again',
  scenarios: 'Scenarios',
  summary: 'Summary',
  console: 'SQL console',
  statusLoading: 'Loading SQLite…',
  statusGenerating: 'Generating {n} service orders… {pct}%',
  statusReady: '{n} fictional service orders, generated in {ms}',
  statusRunning: 'Measuring {i} of {total}: {title}…',
  statusError: 'Something went wrong: {message}',
  before: 'Before',
  after: 'After',
  indexes: 'Indexes',
  noIndex: 'none',
  plan: 'Query plan',
  runHint: 'Run the comparison to measure both versions on your device.',
  faster: '{n}× faster',
  slower: '{n}× slower to insert',
  same: 'Same result ✓',
  different: 'Different results ✗',
  invalid: 'Invalid comparison',
  median: 'median',
  numbers: 'Show numbers',
  colVariant: 'Version',
  colMedian: 'Median',
  colP95: 'P95',
  colMin: 'Minimum',
  colRows: 'Rows',
  colRuns: 'Runs',
  insertLabel: 'Insert {n} orders',
  createIndexes: 'Create the {n} indexes',
  dbSize: 'Database size',
  whyItWorks: 'Why it works',
  honest:
    'Timings are measured now, on your device, and vary between runs. SQLite is not SQL Server, but indexes, sargable queries, cursor pagination, N+1 and covering indexes work the same way.',
  summaryEmpty: 'Run the scenarios to see the summary.',
  colScenario: 'Scenario',
  colDifference: 'Difference',
  colSame: 'Same result',
  consoleIntro:
    'Query the same database (tables service_orders, customers and technicians). Up to 200 rows are shown.',
  consoleRun: 'Run',
  consoleExamples: 'Examples',
  consoleReset: 'Rebuild data',
  consoleRows: '{n} rows in {ms}',
  consoleTruncated: 'showing the first {n}',
  consoleError: 'SQLite error: {message}',
  consoleDone: 'Statement ran in {ms}',
  'customer.title': 'Customer lookup',
  'customer.problem':
    "Without an index, finding a customer's orders makes the database read the whole table.",
  'customer.fix':
    "With an index on customer_id, the database goes straight to that customer's rows.",
  'composite.title': 'Filter + sort',
  'composite.problem':
    'Filter by status and city, sort by date: without an index the database reads everything and then sorts the result.',
  'composite.fix':
    'The (status, city, created_at) index returns rows already filtered and in order, with no sort. Column order matters: equalities first, sort column last.',
  'nonSargable.title': 'Function on the column',
  'nonSargable.problem':
    'strftime(created_at) hides the column from the index: even with the index in place, the database reads the whole table.',
  'nonSargable.fix':
    'Comparing the column itself with a date range lets the database use the index and read only that month.',
  'pagination.title': 'Deep pagination',
  'pagination.problem':
    'With OFFSET {offset}, the database walks and discards {offset} rows to return 50, even with an index.',
  'pagination.fix':
    'Cursor (keyset) pagination resumes where the previous page ended: the cost does not grow with the page number.',
  'nPlusOne.title': 'N+1 queries',
  'nPlusOne.problem':
    "Fetch 200 orders, then each customer's name in a separate query: 201 round trips. The classic ORM mistake.",
  'nPlusOne.fix': 'A JOIN brings the orders and the names in a single query.',
  'covering.title': 'Covering index',
  'covering.problem':
    'Monthly totals per technician: the created_at index finds the rows, but the database still reads each one from the table.',
  'covering.fix':
    'An index holding every column the query needs answers on its own, without touching the table (COVERING INDEX).',
  'writeCost.title': 'The cost of indexes',
  'writeCost.problem':
    'Indexes speed up reads, but every INSERT must update them too, and they take up space.',
  'writeCost.fix':
    'Create the indexes your queries actually use. A spare index is cost with no return.',
};

const STRINGS: Record<Lang, Record<Key, string>> = { pt: PT, en: EN };
const LOCALES: Record<Lang, string> = { pt: 'pt-BR', en: 'en-US' };

export const lang: Lang =
  new URLSearchParams(window.location.search).get('lang')?.toLowerCase() === 'en' ? 'en' : 'pt';
const locale = LOCALES[lang];

type Vars = Record<string, string | number>;

export function t(key: Key, vars: Vars = {}): string {
  return STRINGS[lang][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function scenarioText(
  id: ScenarioId,
  part: 'title' | 'problem' | 'fix',
  vars?: Vars,
): string {
  return t(`${id}.${part}` as Key, vars);
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** Two significant digits below 1 ms (0,036 ms), one decimal above (39,2 ms). */
export function formatMs(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const options: Intl.NumberFormatOptions =
    value < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: value < 100 ? 1 : 0 };
  return `${new Intl.NumberFormat(locale, options).format(value)} ms`;
}

export function formatFactor(value: number): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value);
}

export function formatMegabytes(bytes: number): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(bytes / 1_048_576)} MB`;
}
