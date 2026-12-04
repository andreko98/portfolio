import { LOCALE_TAGS, type Locale } from '../i18n/routes.ts';

const YEAR_MONTH = /^(\d{4})-(\d{2})$/;

/** Formats a `YYYY-MM` period as "jan. de 2022 – atual" / "Jan 2022 – Present". */
export function formatPeriod(
  start: string,
  end: string | undefined,
  locale: Locale,
  presentLabel: string,
): string {
  return `${formatYearMonth(start, locale)} – ${end ? formatYearMonth(end, locale) : presentLabel}`;
}

export function formatYearMonth(value: string, locale: Locale): string {
  const match = YEAR_MONTH.exec(value);
  if (!match) throw new Error(`Invalid year-month "${value}", expected YYYY-MM`);
  const [, year, month] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
