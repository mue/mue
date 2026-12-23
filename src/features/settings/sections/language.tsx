import { useState } from 'react';
import { MdComputer, MdOutlineOpenInNew } from 'react-icons/md';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Radio } from '@/components/settings/controls/radio';
import { SearchInput } from '@/components/settings/controls/search-input';
import { useT, useTranslation } from '@/lib/i18n/translation-context';
import languages from '@/i18n/languages.json';
import percentages from '@/i18n/translation-percentages.json';
import { linkStyle, mainTitleStyle } from '@/components/classes';
import { cn } from 'cn';

const section = 'modals.main.settings.sections.language';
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

export function LanguageOptions() {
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
  const current = options.find((option) => option.value === language);

  return (
    <>
      <div className="mb-[15px] flex items-center justify-between">
        <span className={cn(mainTitleStyle, 'mb-0')}>{t(`${section}.title`)}</span>
        <div className="flex flex-row items-center justify-center gap-5">
          <a
            className={cn(linkStyle, 'flex flex-row items-center gap-[15px]')}
            href="https://hosted.weblate.org/new-lang/mue/mue-tab/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('common.add_translation')}
            <MdOutlineOpenInNew />
          </a>
        </div>
      </div>
      <div className="mb-4">
        <Checkbox
          name="localeFormatting"
          text={t(`${section}.locale_formatting`)}
          category="other"
        />
      </div>
      <div className="mb-4 flex items-center justify-between">
        <SearchInput
          placeholder={t(`${section}.search`)}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {current && (
          <div className="whitespace-nowrap text-[#888]">
            {t(`${section}.current`)}: <strong>{current.native}</strong>
          </div>
        )}
      </div>
      {system && system.value !== language && (
        <button
          type="button"
          onClick={() => changeLanguage(system.value)}
          className="mb-4 flex cursor-pointer items-center gap-2 rounded-[8px] border border-solid border-black/10 bg-black/5 px-4 py-2.5 text-[14px] text-glass-foreground transition-all duration-200 hover:border-black/20 hover:bg-black/10 dark:border-white/10 dark:bg-white/8 dark:hover:border-white/20 dark:hover:bg-white/12"
        >
          <MdComputer className="text-[18px] opacity-80" />
          {t(`${section}.use_system`)}
          <span className="opacity-60">• {system.name}</span>
        </button>
      )}
      <div className="pb-[50px]">
        <Radio name="language" options={shown} element=".other" category="language" />
      </div>
    </>
  );
}

export default LanguageOptions;
