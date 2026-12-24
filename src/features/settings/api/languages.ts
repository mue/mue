import languages from '@/i18n/languages.json';
import percentages from '@/i18n/translation-percentages.json';

const STARTED_FROM = 20;

const completion = percentages as Record<string, number>;

const baseOf = (code: string) => code.split('-')[0] ?? code;

const scriptOf = (code: string) => {
  try {
    const { language, script } = new Intl.Locale(code).maximize();

    return `${language}-${script}`;
  } catch {
    return code;
  }
};

export type Language = { code: string; native: string; percent: number; started: boolean };

export const allLanguages: Language[] = languages
  .map(({ value, name }) => {
    const percent = completion[value] ?? 0;

    return { code: value, native: name, percent, started: percent >= STARTED_FROM };
  })
  .sort((a, b) => a.native.localeCompare(b.native));

export function suggestedLanguages(preferred: readonly string[]) {
  const matches = preferred.map((code) => {
    return (
      allLanguages.find((language) => language.code === code) ??
      allLanguages.find((language) => language.code === baseOf(code)) ??
      allLanguages.find((language) => scriptOf(language.code) === scriptOf(code))
    );
  });

  return [...new Set(matches)].filter((language) => language !== undefined);
}

const KNOWN_AS: Record<string, string> = { arz: 'ar-EG', azb: 'az-Arab' };

export function translatedName(code: string, displayLanguage: string) {
  const base = baseOf(code);
  const variants = allLanguages.filter((language) => baseOf(language.code) === base);

  try {
    const names = new Intl.DisplayNames([displayLanguage], {
      type: 'language',
      fallback: 'none',
    });

    const known = KNOWN_AS[code];

    return names.of(variants.length > 1 ? code : base) ?? (known && names.of(known)) ?? '';
  } catch {
    return '';
  }
}

export const isReadable = (code: string, displayLanguage: string) => {
  return baseOf(code) === baseOf(displayLanguage);
};
