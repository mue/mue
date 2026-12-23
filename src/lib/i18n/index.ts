import i18next, { type ParseKeys, type TFunction } from 'i18next';
import { useSyncExternalStore } from 'react';

import english from '@/i18n/locales/en-GB.json';
import { getSetting, setSetting, settingsStore } from '@/lib/settings';

export type Translate = TFunction;
export type TranslationKey = ParseKeys;

const DEFAULT_LANGUAGE = 'en-GB';

const loaders = import.meta.glob<{ default: Record<string, unknown> }>([
  '../../i18n/locales/*.json',
  '!../../i18n/locales/en-GB.json',
]);

const fileFor = (language: string) => `../../i18n/locales/${language}.json`;

const languageCodes = [
  DEFAULT_LANGUAGE,
  ...Object.keys(loaders).map((path) => path.slice(path.lastIndexOf('/') + 1, -'.json'.length)),
];

export function normalizeLanguage(code: string | null | undefined) {
  const normalized = (code ?? '').replace(/_/g, '-');

  return languageCodes.includes(normalized) ? normalized : DEFAULT_LANGUAGE;
}

const RTL_LANGUAGES = ['ar', 'arz', 'azb', 'fa', 'peo'];

const i18n = i18next.createInstance();

void i18n.init({
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  load: 'currentOnly',
  resources: { [DEFAULT_LANGUAGE]: { translation: english } },
  interpolation: { prefix: '{', suffix: '}', escapeValue: false },
  nsSeparator: false,
  initAsync: false,
});

let bound: Translate = i18n.t.bind(i18n);

i18n.on('languageChanged', () => {
  bound = i18n.t.bind(i18n);
});

export const t = ((...args: unknown[]) =>
  (bound as unknown as (...values: unknown[]) => string)(...args)) as unknown as Translate;

export const getLanguage = () => i18n.language;

const flatten = (value: unknown): string[] => {
  return typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(flatten);
};

export const searchText = (key: string) => {
  return [i18n.language, DEFAULT_LANGUAGE]
    .flatMap((language) => flatten(i18n.getResource(language, 'translation', key)))
    .join(' ');
};

export function translationExists(key: string) {
  return i18n.exists(key);
}

async function apply(language: string) {
  if (!i18n.hasResourceBundle(language, 'translation')) {
    const loader = loaders[fileFor(language)];

    if (loader) {
      i18n.addResourceBundle(language, 'translation', (await loader()).default);
    }
  }

  await i18n.changeLanguage(language);
  document.documentElement.lang = language;

  document.documentElement.dir = RTL_LANGUAGES.includes(language.split('-')[0] ?? '')
    ? 'rtl'
    : 'ltr';
}

export async function initI18n() {
  const stored = getSetting('app.language');
  const language = normalizeLanguage(stored);

  if (stored !== language) {
    setSetting('app.language', language);
  }

  await apply(language);

  settingsStore.subscribe((state) => {
    const next = normalizeLanguage(state.app.language);

    if (next !== i18n.language) {
      void apply(next);
    }
  });
}

export const changeLanguage = (code: string) => setSetting('app.language', normalizeLanguage(code));

const subscribe = (onChange: () => void) => {
  i18n.on('languageChanged', onChange);
  return () => i18n.off('languageChanged', onChange);
};

export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage);
}

export function useT() {
  return useSyncExternalStore(subscribe, () => bound);
}
