// @ts-check
import { renameSync, rmdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const DEFAULT_SITE_URL = 'https://andrekosch.andrekosch98.workers.dev';
const DEFAULT_DEMOS_URL = 'https://andrekosch-demos.andrekosch98.workers.dev';
// `.env` lives at the repo root, but workspace scripts run from `site/`.
const ENV_DIR = fileURLToPath(new URL('../', import.meta.url));
const env = loadEnv(process.env.NODE_ENV ?? 'production', ENV_DIR, '');

/**
 * Empty values fall back to the default; malformed ones fail the build with a clear message.
 * @param {string} name
 * @param {string} fallback
 */
function readUrl(name, fallback) {
  const value = env[name]?.trim() || fallback;
  try {
    return new URL(value).toString();
  } catch {
    throw new Error(`${name} inválida: "${value}". Use uma URL completa, ex.: ${fallback}`);
  }
}

const siteUrl = readUrl('SITE_URL', DEFAULT_SITE_URL);
const demosUrl = readUrl('PUBLIC_DEMOS_URL', DEFAULT_DEMOS_URL);
const demosOrigin = new URL(demosUrl).origin;
// astro:env reads process.env; keep it consistent with the normalized value.
process.env.PUBLIC_DEMOS_URL = demosUrl;

/**
 * Astro only writes the root 404 page as `404.html`. Cloudflare serves the `404.html` nearest to an
 * unknown URL, so the English page needs that file name too.
 * @type {import('astro').AstroIntegration}
 */
const english404 = {
  name: 'english-404',
  hooks: {
    'astro:build:done': ({ dir }) => {
      renameSync(new URL('en/404/index.html', dir), new URL('en/404.html', dir));
      rmdirSync(new URL('en/404/', dir));
    },
  },
};

export default defineConfig({
  site: siteUrl,
  trailingSlash: 'always',
  // Shiki uses inline styles that the CSP below blocks. Switch to Prism if code blocks are needed.
  markdown: { syntaxHighlight: false },
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  env: {
    schema: {
      PUBLIC_DEMOS_URL: envField.string({
        context: 'client',
        access: 'public',
        url: true,
        default: DEFAULT_DEMOS_URL,
      }),
    },
  },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        `frame-src ${demosOrigin}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ],
    },
  },
  integrations: [
    english404,
    sitemap({
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', en: 'en-US' } },
    }),
  ],
});
