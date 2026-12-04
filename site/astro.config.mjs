// @ts-check
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const DEFAULT_SITE_URL = 'https://andrekosch.andrekosch98.workers.dev';
const DEFAULT_DEMOS_URL = 'https://andrekosch-demos.andrekosch98.workers.dev';
const { SITE_URL = DEFAULT_SITE_URL, PUBLIC_DEMOS_URL = DEFAULT_DEMOS_URL } = loadEnv(
  process.env.NODE_ENV ?? 'production',
  process.cwd(),
  '',
);
const demosOrigin = new URL(PUBLIC_DEMOS_URL).origin;

export default defineConfig({
  site: SITE_URL,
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
    sitemap({
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', en: 'en-US' } },
    }),
  ],
});
