import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { demoUrl } from './demos.ts';

describe('demoUrl', () => {
  it('joins base and demo path and appends the language', () => {
    assert.equal(
      demoUrl('https://demos.example.dev', '/bug-breaker/', 'en'),
      'https://demos.example.dev/bug-breaker/?lang=en',
    );
  });

  it('keeps a base path when the demos origin is served from a subfolder', () => {
    assert.equal(
      demoUrl('http://localhost:8788/demos/', 'bug-breaker/', 'pt'),
      'http://localhost:8788/demos/bug-breaker/?lang=pt',
    );
  });

  it('never lets the demo path escape to another origin', () => {
    assert.equal(
      new URL(demoUrl('https://demos.example.dev', '//evil.example/x/', 'pt')).origin,
      'https://demos.example.dev',
    );
  });
});
