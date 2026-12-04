import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const YEAR_MONTH = /^\d{4}-\d{2}$/;
const yearMonth = z.string().regex(YEAR_MONTH, 'Use o formato YYYY-MM');

export const PROJECT_CATEGORIES = ['game', 'dashboard', 'system'] as const;

/** One Markdown file per project and language: `projects/<locale>/<slug>.md`. */
const projects = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      summary: z.string().min(1).max(200),
      category: z.enum(PROJECT_CATEGORIES),
      stack: z.array(z.string().min(1)).min(1),
      /** Path of the demo inside the demos origin, e.g. `/bug-breaker/`. */
      demoPath: z.string().regex(/^\/[a-z0-9-]+\/$/, 'Use /slug-do-projeto/'),
      thumbnail: image(),
      thumbnailAlt: z.string().min(1),
      publishedAt: z.coerce.date(),
      status: z.enum(['live', 'wip']).default('live'),
      featured: z.boolean().default(false),
      sourceUrl: z.url().optional(),
    }),
});

/** Professional profile, one YAML file per language: `profile/<locale>.yaml`. */
export const SKILL_ICONS = [
  'server',
  'layout',
  'database',
  'terminal',
  'layers',
  'pen',
  'check',
] as const;
export type SkillIcon = (typeof SKILL_ICONS)[number];

const profile = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/profile' }),
  schema: z.object({
    name: z.string().min(1),
    headline: z.string().min(1),
    summary: z.string().min(1).max(300),
    about: z.array(z.string().min(1)).min(1),
    location: z.string().optional(),
    links: z.object({ linkedin: z.url(), github: z.url() }),
    /** Where the full certification list lives (e.g. the LinkedIn certifications page). */
    certificationsUrl: z.url().optional(),
    cvPath: z
      .string()
      .regex(/^\/cv\/[\w-]+\.pdf$/)
      .optional(),
    experience: z.array(
      z.object({
        company: z.string().min(1),
        role: z.string().min(1),
        start: yearMonth,
        end: yearMonth.optional(),
        description: z.string().min(1).optional(),
        highlights: z.array(z.string().min(1)).default([]),
        stack: z.array(z.string().min(1)).default([]),
      }),
    ),
    education: z.array(
      z.object({
        institution: z.string().min(1),
        course: z.string().min(1),
        start: yearMonth,
        end: yearMonth.optional(),
      }),
    ),
    /** Short headline numbers shown in the hero, taken from real achievements. */
    stats: z
      .array(z.object({ value: z.string().min(1).max(12), label: z.string().min(1).max(80) }))
      .max(4)
      .default([]),
    skills: z.array(
      z.object({
        group: z.string().min(1),
        icon: z.enum(SKILL_ICONS).optional(),
        items: z.array(z.string()).min(1),
      }),
    ),
    languages: z.array(z.object({ name: z.string().min(1), level: z.string().min(1) })),
  }),
});

export const collections = { projects, profile };
