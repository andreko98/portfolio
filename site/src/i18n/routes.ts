export const LOCALES = ['pt', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt';

/** Locale tags used in <html lang>, hreflang and Intl formatting. */
export const LOCALE_TAGS: Record<Locale, string> = { pt: 'pt-BR', en: 'en-US' };

const PROJECTS_SEGMENT: Record<Locale, string> = { pt: 'projetos', en: 'projects' };

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'pt' ? 'en' : 'pt';
}

function localePrefix(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? '' : `/${locale}`;
}

export function homePath(locale: Locale): string {
  return `${localePrefix(locale)}/`;
}

export function projectsPath(locale: Locale): string {
  return `${localePrefix(locale)}/${PROJECTS_SEGMENT[locale]}/`;
}

export function projectPath(locale: Locale, slug: string): string {
  return `${projectsPath(locale)}${slug}/`;
}
