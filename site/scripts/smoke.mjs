// Smoke check over the built site (see VERIFY.md). Node built-ins only.
// Usage: node site/scripts/smoke.mjs [distDir]   (run `npm run build && npm run build:demos` first)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOCALE_TAGS = ['pt-BR', 'en-US'];
/** Cloudflare serves the nearest 404.html; they have no URL of their own, so no alternates. */
const NOT_FOUND_PAGES = new Map([
  ['/404.html', 'pt-BR'],
  ['/en/404.html', 'en-US'],
]);
const URL_META = new Set(['og:url', 'og:image', 'twitter:image']);
const TAG = /<([a-z][a-z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTRIBUTE = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const ENTITIES = { '&amp;': '&', '&#38;': '&', '&quot;': '"', '&#34;': '"', '&#39;': "'" };

const repo = fileURLToPath(new URL('../../', import.meta.url));
const dist = resolve(process.argv[2] ?? join(repo, 'site/dist'));
const demos = join(repo, 'demos/public');
const problems = [];

function fail(message) {
  problems.push(message);
}

function finish(summary) {
  if (problems.length === 0) {
    console.log(`smoke: OK (${summary})`);
    process.exit(0);
  }
  const unique = [...new Set(problems)];
  for (const problem of unique) console.error(`- ${problem}`);
  console.error(`smoke: FAIL (${unique.length} problem(s) in ${dist})`);
  process.exit(1);
}

/** Files below `root` as URL paths. Matching against a Set stays case-sensitive, like production. */
function listFiles(root) {
  if (!existsSync(root)) return new Set();
  const entries = readdirSync(root, { recursive: true, withFileTypes: true });
  return new Set(
    entries
      .filter((entry) => entry.isFile())
      .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
      .map((path) => `/${path}`),
  );
}

function filePath(url) {
  const path = decodeURIComponent(url.pathname);
  return path.endsWith('/') ? `${path}index.html` : path;
}

function decode(value) {
  return value.replace(/&(amp|quot|#34|#38|#39);/g, (entity) => ENTITIES[entity]);
}

function parsePage(html) {
  // Comments and script/style bodies are not markup; the opening tags stay (they carry `src`).
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3');
  const tags = [...markup.matchAll(TAG)].map(([, name, rest]) => ({
    name: name.toLowerCase(),
    attrs: Object.fromEntries(
      [...rest.matchAll(ATTRIBUTE)].map((match) => [
        match[1].toLowerCase(),
        decode(match[2] ?? match[3] ?? match[4] ?? ''),
      ]),
    ),
  }));
  const head = markup.match(/<head\b[\s\S]*?<\/head>/i)?.[0] ?? '';
  return {
    tags,
    titles: [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((match) => match[1]),
    lang: tags.find((tag) => tag.name === 'html')?.attrs.lang,
    ids: new Set(tags.map((tag) => tag.attrs.id).filter(Boolean)),
    links: tags.filter((tag) => tag.name === 'link').map((tag) => tag.attrs),
  };
}

const files = listFiles(dist);
const demoFiles = listFiles(demos);
const pages = new Map(
  [...files]
    .filter((file) => file.endsWith('.html'))
    .map((file) => [file, parsePage(readFileSync(join(dist, file), 'utf8'))]),
);
const canonical = pages.get('/index.html')?.links.find((link) => link.rel === 'canonical')?.href;
if (!canonical) {
  fail('/index.html is missing or has no canonical link: run `npm run build` first');
  finish();
}
const origin = new URL(canonical).origin;
let references = 0;
let embeds = 0;

/** Resolves `value` as seen from `from`; reports it when it is internal and leads nowhere. */
function checkReference(value, from) {
  const url = URL.parse(value, new URL(from, origin));
  if (!url) return fail(`${from}: invalid URL "${value}"`);
  if (url.origin !== origin) return; // external, mailto:, data:, ...
  references += 1;
  const target = filePath(url);
  if (!files.has(target)) return fail(`${from}: broken reference "${value}"`);
  const anchor = decodeURIComponent(url.hash.slice(1));
  if (anchor && pages.has(target) && !pages.get(target).ids.has(anchor)) {
    fail(`${from}: missing anchor "${value}"`);
  }
}

function checkDemo(value, from) {
  const url = URL.parse(value);
  if (!url) return fail(`${from}: invalid demo URL "${value}"`);
  embeds += 1;
  if (!demoFiles.has(filePath(url))) {
    fail(`${from}: demo embed "${url.pathname}" has no index.html in demos/public (build:demos?)`);
  }
}

function alternate(page, locale) {
  const href = page.links.find(
    (link) => link.rel === 'alternate' && link.hreflang === locale,
  )?.href;
  return href ? URL.parse(href, origin) : null;
}

/** Every page names itself and its translation, and the translation links back. */
function checkTranslations(page, path, file) {
  if (!LOCALE_TAGS.includes(page.lang))
    return fail(`${path}: unexpected <html lang="${page.lang}">`);
  for (const locale of LOCALE_TAGS) {
    const url = alternate(page, locale);
    if (!url) {
      fail(`${path}: no ${locale} alternate`);
      continue;
    }
    const targetFile = filePath(url);
    const target = pages.get(targetFile);
    if (url.origin !== origin || !target) {
      fail(`${path}: ${locale} alternate points to a missing page "${url.href}"`);
    } else if (locale === page.lang) {
      if (targetFile !== file) fail(`${path}: ${locale} alternate should point to itself`);
    } else if (target.lang !== locale) {
      fail(`${path}: ${locale} alternate points to a "${target.lang}" page`);
    } else {
      const back = alternate(target, page.lang);
      if (!back || filePath(back) !== file) {
        fail(`${path}: ${locale} alternate "${url.pathname}" does not link back`);
      }
    }
  }
}

for (const [file, page] of pages) {
  const path = file.replace(/index\.html$/, '');
  const h1 = page.tags.filter((tag) => tag.name === 'h1').length;
  if (h1 !== 1) fail(`${path}: expected exactly one <h1>, found ${h1}`);
  if (page.titles.length !== 1 || !page.titles[0].trim()) {
    fail(`${path}: expected exactly one non-empty <title>`);
  }
  const descriptions = page.tags.filter((t) => t.name === 'meta' && t.attrs.name === 'description');
  if (descriptions.length !== 1 || !descriptions[0].attrs.content?.trim()) {
    fail(`${path}: expected exactly one non-empty meta description`);
  }

  for (const { name, attrs } of page.tags) {
    if (name === 'img' && attrs.alt === undefined)
      fail(`${path}: <img> without alt "${attrs.src}"`);
    for (const value of [attrs.href, attrs.src]) {
      if (value !== undefined) checkReference(value, path);
    }
    for (const candidate of attrs.srcset?.split(',') ?? []) {
      checkReference(candidate.trim().split(/\s+/)[0], path);
    }
    if (name === 'meta' && URL_META.has(attrs.property ?? attrs.name)) {
      checkReference(attrs.content, path);
    }
    if (attrs['data-demo'] !== undefined) checkDemo(attrs['data-src'], path);
  }

  if (!NOT_FOUND_PAGES.has(file)) checkTranslations(page, path, file);
}

for (const [file, lang] of NOT_FOUND_PAGES) {
  if (pages.get(file)?.lang !== lang) fail(`${file}: missing, or <html lang> is not ${lang}`);
}

// Browsers and crawlers ask for this path without reading the page's icon link.
if (!files.has('/favicon.ico')) fail('/favicon.ico: missing');

const robots = files.has('/robots.txt') ? readFileSync(join(dist, 'robots.txt'), 'utf8') : '';
const sitemap = robots.match(/^Sitemap:\s*(\S+)/m)?.[1];
if (sitemap) checkReference(sitemap, '/robots.txt');
else fail('/robots.txt: missing, or has no Sitemap line');

for (const file of files) {
  if (!/^\/sitemap.*\.xml$/.test(file)) continue;
  const xml = readFileSync(join(dist, file), 'utf8');
  for (const [, loc, href] of xml.matchAll(/<loc>([^<]+)<\/loc>|\shref="([^"]+)"/g)) {
    checkReference(decode(loc ?? href), file);
  }
}

finish(`${pages.size} pages, ${references} internal references, ${embeds} demo embeds`);
