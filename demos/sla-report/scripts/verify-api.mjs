// npm run verify:api: proves the SLA report API against a real SQL Server.
// Needs the .NET 10 SDK and SLA_SQL_CONNECTION, a connection string without a database, for example
//   Server=(localdb)\MSSQLLocalDB;Integrated Security=true;TrustServerCertificate=true
// The tests create uniquely named databases and drop them. `npm run verify` does not need SQL Server.
// The evidence test writes a fresh evidence file; it must match the committed one in every deterministic
// field. `npm run verify:api -- --update` writes it instead (set SLA_MACHINE_LABEL to label the timings).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dotnetDir = fileURLToPath(new URL('../dotnet/', import.meta.url));
const env = {
  ...process.env,
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_NOLOGO: '1',
  DOTNET_CLI_UI_LANGUAGE: 'en',
};

if (!process.env.SLA_SQL_CONNECTION) {
  console.error(
    'verify:api: set SLA_SQL_CONNECTION to a SQL Server connection string without a database, for example\n' +
      '  Server=(localdb)\\MSSQLLocalDB;Integrated Security=true;TrustServerCertificate=true',
  );
  process.exit(2);
}

function dotnet(title, args, extraEnv = {}) {
  console.log(`\n> dotnet ${args.join(' ')}`);
  const started = performance.now();
  const run = spawnSync('dotnet', args, {
    cwd: dotnetDir,
    stdio: 'inherit',
    env: { ...env, ...extraEnv },
  });
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  if (run.status !== 0) {
    throw new Error(
      `${title} failed (exit ${run.status ?? run.error?.message}) after ${seconds} s`,
    );
  }
  console.log(`verify:api: ${title} OK (${seconds} s)`);
}

const temp = mkdtempSync(join(tmpdir(), 'sla-verify-'));
let failed = false;
try {
  const script = join(temp, 'migrate.sql');
  dotnet('tool restore', ['tool', 'restore']);
  // Build once; dotnet ef needs the restored, built project (a fresh checkout has neither).
  dotnet('build', ['build', 'SlaReport.slnx']);
  dotnet('no pending model changes', [
    'ef',
    'migrations',
    'has-pending-model-changes',
    '--project',
    'SlaReport.Api',
    '--no-build',
  ]);
  dotnet('idempotent migration script', [
    'ef',
    'migrations',
    'script',
    '--idempotent',
    '--project',
    'SlaReport.Api',
    '--no-build',
    '--output',
    script,
  ]);
  const evidence = join(temp, 'evidence.json');
  dotnet('integration tests', ['test', 'SlaReport.slnx', '--no-build'], {
    SLA_IDEMPOTENT_SCRIPT: script,
    SLA_EVIDENCE_OUT: evidence,
  });
  const update = process.argv.includes('--update');
  const compare = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('evidence.mjs', import.meta.url)), 'compare', evidence].concat(
      update ? ['--update'] : [],
    ),
    { stdio: 'inherit' },
  );
  if (compare.status !== 0) {
    throw new Error(
      update ? 'writing the evidence failed' : 'evidence differs from the committed file',
    );
  }
} catch (error) {
  failed = true;
  console.error(`verify:api: ${error.message}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
