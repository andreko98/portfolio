import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/routes.ts';

export type Project = CollectionEntry<'projects'> & { slug: string };

/** Projects of one language, newest first. */
export async function getProjects(locale: Locale): Promise<Project[]> {
  const entries = await getCollection('projects', ({ id }) => id.startsWith(`${locale}/`));
  return entries
    .map((entry) => ({ ...entry, slug: entry.id.slice(locale.length + 1) }))
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getProfile(locale: Locale) {
  const entry = await getEntry('profile', locale);
  if (!entry) throw new Error(`Missing profile content: src/content/profile/${locale}.yaml`);
  return entry.data;
}
