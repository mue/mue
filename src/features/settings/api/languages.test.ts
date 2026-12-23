import { describe, expect, it } from 'vitest';

import { translatedName, suggestedLanguages } from '@/features/settings/api/languages';

const suggest = (...preferred: string[]) => suggestedLanguages(preferred).map(({ code }) => code);

describe('suggested languages', () => {
  it('keeps the order of the browser and lists each language once', () => {
    expect(suggest('fr-CA', 'en-GB', 'fr', 'en-US')).toEqual(['fr', 'en-GB', 'en-US']);
  });

  it('matches regions and scripts Mue has no exact translation for', () => {
    expect(suggest('de-AT')).toEqual(['de-DE']);
    expect(suggest('zh-TW')).toEqual(['zh-Hant']);
    expect(suggest('zh-SG')).toEqual(['zh-CN']);
  });

  it('skips languages without a translation and codes that are not valid', () => {
    expect(suggest('cy', 'not_a_code')).toEqual([]);
  });
});

describe('the name of a language', () => {
  it('names the region only when there is more than one', () => {
    expect(translatedName('de-DE', 'en-GB')).toBe('German');
    expect(translatedName('pt-BR', 'en-GB')).toContain('Brazil');
  });

  it('is empty when the browser does not know it', () => {
    expect(translatedName('not_a_code', 'en-GB')).toBe('');
  });
});
