// Cross-platform dotnet resolver + publish/test. Zero npm deps: node:child_process, node:fs, node:path, node:https.
// Does NOT install SDK/workload globally; only `dotnet restore` (NuGet) is performed implicitly by dotnet.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, createWriteStream, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { get } from 'node:https';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..'); // demos/work-orders
const repoRoot = resolve(projectRoot, '..', '..'); // repo root

const ENV = {
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1',
  DOTNET_NOLOGO: '1',
  DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1',
};

function which(cmd) {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], {
    encoding: 'utf8',
  });
  return probe.status === 0;
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) process.exit(res.status ?? 1);
  return res;
}

async function resolveDotnet() {
  // 1. dotnet on PATH starting with 10.0.
  if (which('dotnet')) {
    const v = spawnSync('dotnet', ['--version'], { encoding: 'utf8' });
    const version = (v.stdout || '').trim();
    if (version.startsWith('10.0.')) return { cmd: 'dotnet', env: {} };
  }
  // 2. repo-local <repo>/.dotnet/dotnet
  const local = join(repoRoot, '.dotnet', process.platform === 'win32' ? 'dotnet.exe' : 'dotnet');
  if (existsSync(local)) return { cmd: local, env: { DOTNET_ROOT: join(repoRoot, '.dotnet') } };
  // 3. non-win32: download dotnet-install.sh
  if (process.platform !== 'win32') return installDotnetUnix();
  throw new Error(
    'dotnet SDK 10.0.x not found. Install .NET SDK 10 (https://dotnet.microsoft.com/download/dotnet/10.0). On Windows, no workload install is required for this project.',
  );
}

async function installDotnetUnix() {
  const dir = join(repoRoot, '.dotnet');
  mkdirSync(dir, { recursive: true });
  const script = join(dir, 'dotnet-install.sh');
  await download('https://dot.net/v1/dotnet-install.sh', script);
  run('bash', [script, '--channel', '10.0', '--no-path', '--install-dir', dir]);
  return { cmd: join(dir, 'dotnet'), env: { DOTNET_ROOT: dir } };
}

const DOWNLOAD_TIMEOUT_MS = 60_000;

function download(url, dest) {
  return new Promise((resolvePromise, reject) => {
    const file = createWriteStream(dest);
    const request = get(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        download(res.headers.location, dest).then(resolvePromise, reject);
        return;
      }
      if (res.statusCode !== 200) {
        file.close();
        reject(new Error(`Download failed (${res.statusCode}): ${url}`));
        return;
      }
      res.on('aborted', () => reject(new Error(`Download interrupted: ${url}`)));
      res.pipe(file);
      file.on('finish', () => file.close(() => resolvePromise()));
    });
    request.on('error', reject);
    // A stalled connection must not eat the CI time budget.
    request.setTimeout(DOWNLOAD_TIMEOUT_MS, () =>
      request.destroy(new Error(`Download timed out after ${DOWNLOAD_TIMEOUT_MS} ms: ${url}`)),
    );
  });
}

function dotnetEnv(resolved) {
  return { ...process.env, ...ENV, ...resolved.env };
}

const [, , subcommand, ...rest] = process.argv;

// Top-level await: on Linux the SDK may have to be downloaded first.
const resolved = await resolveDotnet();
const env = dotnetEnv(resolved);
const wasmCsproj = join(projectRoot, 'dotnet', 'WorkOrders.Wasm', 'WorkOrders.Wasm.csproj');
const testsCsproj = join(projectRoot, 'dotnet', 'WorkOrders.Tests', 'WorkOrders.Tests.csproj');
const outDir = join(projectRoot, 'dotnet', 'out');

if (subcommand === 'publish') {
  const ifMissing = rest.includes('--if-missing');
  if (ifMissing && existsSync(join(outDir, 'wwwroot', '_framework', 'dotnet.js'))) {
    // nothing to do
  } else {
    // Fingerprinted files from older builds would otherwise pile up and ship with the demo.
    rmSync(outDir, { recursive: true, force: true });
    run(resolved.cmd, ['publish', wasmCsproj, '-c', 'Release', '-o', outDir], { env });
  }
} else if (subcommand === 'test') {
  run(resolved.cmd, ['test', testsCsproj, '-c', 'Release', '--verbosity', 'minimal', '--nologo'], {
    env,
  });
} else {
  console.error(`unknown subcommand: ${subcommand ?? '(none)'}`);
  process.exit(1);
}
