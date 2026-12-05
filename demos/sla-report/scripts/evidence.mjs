// Evidence for the SLA report demo page (demos/public/sla-report/evidence.json).
//   node evidence.mjs check                 used by `npm run verify` (no SQL Server): the committed evidence
//                                           is well formed and was recorded from the current sources
//   node evidence.mjs compare <file> [--update]
//                                           used by `npm run verify:api`: stamps a freshly generated file with
//                                           the source hash and fails if any deterministic field differs from
//                                           the committed one (--update writes it instead)
// Deterministic = everything except "informational" (timings, server and runtime versions, generation time).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const sourceRoot = join(repo, 'demos/sla-report/dotnet');
const committedPath = join(repo, 'demos/public/sla-report/evidence.json');
const SKIP_DIRS = new Set(['bin', 'obj', 'TestResults', '.vs']);

/** SHA-256 over every source file of the API and its tests (path + content, LF line endings), sorted by path. */
export function sourceHash() {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name));
      } else {
        files.push(relative(sourceRoot, join(dir, entry.name)).split(sep).join('/'));
      }
    }
  };
  walk(sourceRoot);
  files.sort();
  const hash = createHash('sha256');
  for (const file of files) {
    const content = readFileSync(join(sourceRoot, file)).toString('utf8').replace(/\r\n/g, '\n');
    hash.update(`${file}\n${content}\n`);
  }
  return { root: 'demos/sla-report/dotnet', files: files.length, sha256: hash.digest('hex') };
}

function deterministic(evidence) {
  const copy = structuredClone(evidence);
  delete copy.informational;
  return copy;
}

/** Paths where two values differ, for a readable failure. */
function differences(a, b, path = '') {
  if (isDeepStrictEqual(a, b)) return [];
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].flatMap((key) => differences(a[key], b[key], `${path}/${key}`));
  }
  // Long strings (SQL) are shown from shortly before the first differing character.
  let from = 0;
  if (typeof a === 'string' && typeof b === 'string') {
    while (a[from] === b[from]) from++;
    from = Math.max(0, from - 20);
  }
  const show = (value) => JSON.stringify(typeof value === 'string' ? value.slice(from) : value);
  return [
    `${path || '/'}: committed ${show(a)?.slice(0, 120)} | generated ${show(b)?.slice(0, 120)}`,
  ];
}

function problems(evidence) {
  const found = [];
  const need = (condition, message) => condition || found.push(message);
  need(evidence?.schema === 1, 'schema must be 1');
  const [report, invalid] = evidence?.examples ?? [];
  need(report?.response?.status === 200, 'first example must be a 200 report');
  need(invalid?.response?.status === 400, 'second example must be a 400 validation error');
  need(invalid?.sqlQueries === 0, 'the validation error must be returned before any SQL runs');
  need(
    invalid?.response?.contentType?.startsWith('application/problem+json'),
    'validation error must be problem+json',
  );
  const versions = evidence?.comparison?.versions ?? [];
  need(versions.length === 2, 'comparison must have two versions');
  need(
    new Set(versions.map((v) => v.responseSha256)).size === 1,
    'both versions must return the same body',
  );
  need(evidence?.comparison?.sameResponseBody === true, 'sameResponseBody must be true');
  need(typeof evidence?.source?.sha256 === 'string', 'source stamp missing');
  need(typeof evidence?.informational?.timing === 'object', 'informational timing missing');
  return found;
}

function read(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function fail(lines) {
  for (const line of lines) console.error(`evidence: ${line}`);
  process.exit(1);
}

const [command, file, flag] = process.argv.slice(2);
if (command === 'check') {
  const committed = read(committedPath);
  const found = problems(committed);
  const current = sourceHash();
  if (committed.source?.sha256 !== current.sha256) {
    found.push(
      `stale: recorded from sources ${committed.source?.sha256?.slice(0, 12)}, current sources are ${current.sha256.slice(0, 12)}. ` +
        'Run `npm run verify:api -- --update` against SQL Server.',
    );
  }
  if (found.length) fail(found);
  console.log(`evidence: OK (sources ${current.sha256.slice(0, 12)}, ${current.files} files)`);
} else if (command === 'compare' && file) {
  const generated = { source: sourceHash(), ...read(file) };
  const found = problems(generated);
  if (found.length) fail(found);
  if (flag === '--update') {
    writeFileSync(committedPath, `${JSON.stringify(generated, null, 2)}\n`);
    console.log(
      `evidence: wrote ${relative(repo, committedPath)} (sources ${generated.source.sha256.slice(0, 12)})`,
    );
  } else {
    const diff = differences(deterministic(read(committedPath)), deterministic(generated));
    if (diff.length) fail(['deterministic fields differ from the committed evidence:', ...diff]);
    console.log('evidence: deterministic fields match the committed evidence');
  }
} else {
  console.error('usage: node evidence.mjs check | compare <generated.json> [--update]');
  process.exit(2);
}
