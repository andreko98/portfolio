import { z } from 'astro/zod';

const PROJECT_LINK_ERROR = 'Use demoPath ou liveUrl, nunca os dois nem nenhum';

/**
 * Adds how a project is opened: either `demoPath`, a demo embedded from the demos origin
 * (e.g. `/bug-breaker/`), or `liveUrl`, an https site of its own that the card opens in a
 * new tab (for apps that cannot run in the demo frame). Never both and never neither.
 */
export function withProjectLink<Shape extends z.ZodRawShape>(shape: Shape) {
  return z
    .object({
      ...shape,
      demoPath: z
        .string()
        .regex(/^\/[a-z0-9-]+\/$/, 'Use /slug-do-projeto/')
        .optional(),
      liveUrl: z.url({ protocol: /^https$/ }).optional(),
    })
    .refine((project) => hasOneLink(project as ProjectLink), { error: PROJECT_LINK_ERROR });
}

interface ProjectLink {
  demoPath?: string;
  liveUrl?: string;
}

function hasOneLink({ demoPath, liveUrl }: ProjectLink): boolean {
  return (demoPath === undefined) !== (liveUrl === undefined);
}
