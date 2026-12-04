import type { Locale } from '../i18n/routes.ts';

/**
 * Builds the absolute URL of a demo hosted on the separate demos origin.
 * The demo receives the visitor language through the `lang` query param.
 */
export function demoUrl(demosBaseUrl: string, demoPath: string, locale: Locale): string {
  const url = new URL(demoPath.replace(/^\/+/, ''), ensureTrailingSlash(demosBaseUrl));
  url.searchParams.set('lang', locale);
  return url.toString();
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`;
}
