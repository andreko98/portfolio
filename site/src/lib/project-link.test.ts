import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { z } from 'astro/zod';
import { withProjectLink } from './project-link.ts';

const schema = withProjectLink({ title: z.string().min(1) });

function issues(data: unknown): string[] {
  const result = schema.safeParse(data);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('withProjectLink', () => {
  it('accepts a project with an embedded demo path', () => {
    assert.deepEqual(issues({ title: 'Bug Breaker', demoPath: '/bug-breaker/' }), []);
  });

  it('accepts a project with an external https live URL', () => {
    assert.deepEqual(issues({ title: 'PortMMO', liveUrl: 'https://game.example.dev/' }), []);
  });

  it('rejects a project with both a demo path and a live URL', () => {
    assert.deepEqual(
      issues({ title: 'X', demoPath: '/x/', liveUrl: 'https://game.example.dev/' }),
      ['Use demoPath ou liveUrl, nunca os dois nem nenhum'],
    );
  });

  it('rejects a project with neither a demo path nor a live URL', () => {
    assert.deepEqual(issues({ title: 'X' }), ['Use demoPath ou liveUrl, nunca os dois nem nenhum']);
  });

  it('rejects a live URL that is not https', () => {
    assert.equal(issues({ title: 'X', liveUrl: 'http://game.example.dev/' }).length, 1);
  });

  it('keeps the /slug/ rule for demo paths', () => {
    assert.deepEqual(issues({ title: 'X', demoPath: 'bug-breaker' }), ['Use /slug-do-projeto/']);
  });
});
