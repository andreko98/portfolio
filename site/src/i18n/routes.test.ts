import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { homePath, isLocale, otherLocale, projectPath, projectsPath } from './routes.ts';

describe('routes', () => {
  it('keeps the default locale (pt) without prefix', () => {
    assert.equal(homePath('pt'), '/');
    assert.equal(projectsPath('pt'), '/projetos/');
    assert.equal(projectPath('pt', 'bug-breaker'), '/projetos/bug-breaker/');
  });

  it('prefixes english routes and translates the projects segment', () => {
    assert.equal(homePath('en'), '/en/');
    assert.equal(projectsPath('en'), '/en/projects/');
    assert.equal(projectPath('en', 'bug-breaker'), '/en/projects/bug-breaker/');
  });

  it('recognizes only supported locales', () => {
    assert.equal(isLocale('pt'), true);
    assert.equal(isLocale('en'), true);
    assert.equal(isLocale('es'), false);
  });

  it('switches to the other locale', () => {
    assert.equal(otherLocale('pt'), 'en');
    assert.equal(otherLocale('en'), 'pt');
  });
});
