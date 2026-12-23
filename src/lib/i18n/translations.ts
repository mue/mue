import I18n from '@eartharoid/i18n';

type Messages = ConstructorParameters<typeof I18n>[1][string];
type Locales = Record<string, Messages>;

const localeLoaders = import.meta.glob<{ default: Messages }>('../../i18n/locales/*.json');

const loadedTranslations: Locales = {};

export async function loadTranslation(locale: string) {
  const cached = loadedTranslations[locale];
  if (cached) return cached;

  const loader = localeLoaders[`../../i18n/locales/${locale}.json`];
  if (!loader) throw new Error(`Translation file not found for locale: ${locale}`);

  const data = (await loader()).default;
  loadedTranslations[locale] = data;
  return data;
}

export async function loadTranslationWithFallback(locale: string): Promise<Locales> {
  const enGB = await loadTranslation('en_GB');
  if (locale === 'en_GB') return { en_GB: enGB };
  return { en_GB: enGB, [locale]: await loadTranslation(locale) };
}

export function initTranslations(_locale: string, translations: Locales) {
  return new I18n('en_GB', translations);
}

export function getAvailableLocales() {
  return Object.keys(localeLoaders)
    .map((path) => path.match(/locales\/(.+)\.json/)?.[1])
    .filter((locale): locale is string => Boolean(locale));
}

export function getLoadedTranslations(): Locales {
  return { ...loadedTranslations };
}

export function getLoadedTranslation(locale: string) {
  return loadedTranslations[locale];
}
