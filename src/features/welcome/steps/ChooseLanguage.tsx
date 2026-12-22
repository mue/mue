import { useState } from 'react';
import { MdOutlineOpenInNew } from 'react-icons/md';
import { Radio, SearchInput } from 'components/Form/Settings';
import { ORG_NAME, REPO_NAME } from 'config/constants';
import { useT, useTranslation } from 'contexts/TranslationContext';
import languages from '@/i18n/languages.json';
import percentages from '@/i18n/translationPercentages.json';
import { Step } from '../Step';

const completion = percentages as Record<string, { percent?: number }>;
const browser = navigator.language.replace('-', '_');
const system =
  languages.find((lang) => lang.value === browser) ||
  languages.find((lang) => lang.value.startsWith(browser.split('_')[0] ?? browser));

const localName = (names: Intl.DisplayNames, code: string) => {
  try {
    return names.of(code.replace('_', '-'))?.split(' (')[0];
  } catch {
    return undefined;
  }
};

export function ChooseLanguage() {
  const t = useT();
  const { language, changeLanguage } = useTranslation();
  const [query, setQuery] = useState('');

  const names = new Intl.DisplayNames([language.replace('_', '-')], { type: 'language' });
  const options = languages
    .map((lang) => {
      const percent = completion[lang.value]?.percent || 0;
      const local = localName(names, lang.value) || lang.name;
      return {
        value: lang.value,
        native: lang.name,
        search: `${lang.name} ${local}`.toLowerCase(),
        name: (
          <>
            {lang.name}{' '}
            {local === lang.name ? (
              <span className="text-[0.85em] text-[#999]">({percent}%)</span>
            ) : (
              <span className="text-[0.85em] text-[#999]">
                ({local} • {percent}%)
              </span>
            )}
          </>
        ),
      };
    })
    .sort((a, b) => a.native.localeCompare(b.native));

  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((option) => option.search.includes(needle)) : options;

  return (
    <Step
      title={t('modals.welcome.sections.language.title')}
      subtitle={
        <>
          {t('modals.welcome.sections.language.description')}{' '}
          <a
            href={`https://github.com/${ORG_NAME}/${REPO_NAME}`}
            className="link inline-flex! items-center gap-[0.2em]!"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <MdOutlineOpenInNew />
          </a>
        </>
      }
    >
      {system && system.value !== language && (
        <button
          type="button"
          onClick={() => changeLanguage(system.value)}
          className="mb-3 flex w-fit cursor-pointer items-center gap-2 rounded-[8px] border border-solid border-black/10 bg-black/5 px-4 py-2.5 text-[14px] text-glass-foreground transition-all duration-200 hover:border-black/20 hover:bg-black/10 dark:border-white/10 dark:bg-white/8 dark:hover:border-white/20 dark:hover:bg-white/12"
        >
          {t('modals.main.settings.sections.language.use_system')} ({system.name})
        </button>
      )}
      <div className="mb-4">
        <SearchInput
          placeholder={t('modals.main.settings.sections.language.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          fullWidth
        />
      </div>
      <div className="pb-[50px]">
        <Radio name="language" options={shown} category="welcomeLanguage" />
      </div>
    </Step>
  );
}
