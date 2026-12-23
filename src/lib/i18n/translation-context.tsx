import type I18n from '@eartharoid/i18n';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import variables from '@/config/variables';
import {
  getLoadedTranslation,
  initTranslations,
  loadTranslationWithFallback,
} from '@/lib/i18n/translations';
import EventBus from '@/lib/eventbus';

type Values = Record<string, string | number>;
export type Translate = (key: string, values?: Values) => string;

type TranslationState = {
  language: string;
  languagecode: string;
  changeLanguage: (language: string) => Promise<void>;
  isLoading: boolean;
  t: Translate;
};

const RTL_LANGUAGES = ['ar', 'arz', 'azb', 'fa', 'peo'];
const direction = (language: string) =>
  RTL_LANGUAGES.includes(language.split('_')[0] ?? '') ? 'rtl' : 'ltr';

const applyDocumentLanguage = (language: string) => {
  document.documentElement.lang = language.replace('_', '-');
  document.documentElement.dir = direction(language);
};

const TranslationContext = createContext<TranslationState | null>(null);

type Props = {
  children: ReactNode;
  initialLanguage: string;
  initialTranslations: Parameters<typeof initTranslations>[1];
};

export function TranslationProvider({ children, initialLanguage, initialTranslations }: Props) {
  const [language, setLanguage] = useState(initialLanguage);
  const [isLoading, setIsLoading] = useState(false);
  const i18n = useRef<I18n>(initTranslations(initialLanguage, initialTranslations));

  useEffect(() => {
    variables.language = i18n.current;
    variables.languagecode = language;
    applyDocumentLanguage(language);
  }, [language]);

  const changeLanguage = useCallback(
    async (next: string) => {
      setIsLoading(true);
      try {
        const translated = initTranslations(next, await loadTranslationWithFallback(next));
        const tabName = localStorage.getItem('tabName');
        const oldDefault = i18n.current.getMessage(language, 'tabname');

        i18n.current = translated;
        variables.language = translated;
        variables.languagecode = next;
        applyDocumentLanguage(next);

        if (!tabName || tabName === oldDefault) {
          const loaded = getLoadedTranslation(next) as { tabname?: string } | undefined;
          const newTabName = loaded?.tabname || translated.getMessage(next, 'tabname') || 'Mue';
          localStorage.setItem('tabName', newTabName);
          document.title = newTabName;
        }

        localStorage.setItem('language', next);
        localStorage.removeItem('currentWeather');
        setLanguage(next);
      } catch (error) {
        console.error('Failed to load language:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [language],
  );

  const t = useCallback<Translate>(
    (key, values = {}) => {
      try {
        return i18n.current.getMessage(language, key, values) ?? '';
      } catch {
        try {
          return i18n.current.getMessage('en_GB', key, values) ?? '';
        } catch {
          return key;
        }
      }
    },
    [language],
  );

  useEffect(() => {
    const onLanguageChange = (data: { language?: string } | undefined) => {
      if (data?.language) changeLanguage(data.language);
    };
    EventBus.on('languageChange', onLanguageChange);
    return () => EventBus.off('languageChange', onLanguageChange);
  }, [changeLanguage]);

  useEffect(() => {
    variables.getMessage = t;
  }, [t]);

  const value = useMemo(
    () => ({ language, languagecode: language, changeLanguage, isLoading, t }),
    [language, changeLanguage, isLoading, t],
  );

  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>;
}

export function useTranslation() {
  const context = useContext(TranslationContext);
  if (!context) throw new Error('useTranslation must be used within a TranslationProvider');
  return context;
}

export function useT() {
  return useTranslation().t;
}
