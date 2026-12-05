import { describe, expect, it } from 'vitest';

import { DOMAIN_ERROR_CODES, type DomainErrorCode } from './types';
import { TranslationService } from './i18n';

describe('i18n', () => {
  it('every domain error code has PT + EN translation (no untranslated code)', () => {
    const pt = new TranslationService('pt');
    const en = new TranslationService('en');
    for (const code of DOMAIN_ERROR_CODES) {
      const ptMsg = pt.error(code);
      const enMsg = en.error(code);
      expect(ptMsg).not.toBe(`error.${code}`);
      expect(enMsg).not.toBe(`error.${code}`);
      expect(ptMsg.length).toBeGreaterThan(0);
      expect(enMsg.length).toBeGreaterThan(0);
    }
  });

  it('error messageKey + params', () => {
    const i18n = new TranslationService('pt');
    expect(
      i18n.error({
        code: 'TERMINAL_STATUS' as DomainErrorCode,
        messageKey: 'error.TERMINAL_STATUS',
      }),
    ).toBeTruthy();
  });

  it('`?lang=pt|en` default pt + document lang', () => {
    expect(new TranslationService('en').t('app.title')).toBe('White-Label Work Orders');
    expect(new TranslationService('pt').t('app.title')).toBe('Ordens de Serviço White-Label');
  });

  it('domain statuses, SLA states and audit actions are all translated', () => {
    for (const lang of ['pt', 'en'] as const) {
      const i18n = new TranslationService(lang);
      for (const key of [
        ...['PendingApproval', 'Approved', 'InField', 'Completed', 'Cancelled'].map(
          (s) => `status.${s}`,
        ),
        ...['OnTrack', 'AtRisk', 'Breached', 'Met', 'NotApplicable'].map((s) => `sla.${s}`),
        ...['created', 'approve', 'dispatch', 'complete', 'cancel'].map((a) => `audit.${a}`),
      ])
        expect(i18n.t(key)).not.toBe(key);
    }
  });

  it('currency + dates via Intl', () => {
    const pt = new TranslationService('pt');
    expect(pt.currency(250000)).toContain('2.500');
    expect(pt.date('2026-12-01T12:00:00.000Z').length).toBeGreaterThan(0);
  });
});
