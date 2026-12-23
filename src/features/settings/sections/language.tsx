import { ExternalLinkIcon, MonitorIcon } from 'lucide-react';
import { useState } from 'react';

import { Radio } from '@/components/settings/controls/radio';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import languages from '@/i18n/languages.json';
import percentages from '@/i18n/translation-percentages.json';
import { changeLanguage, useLanguage, useT } from '@/lib/i18n';

const completion = percentages as Record<string, number>;

const browser = navigator.language;
const system =
  languages.find((lang) => lang.value === browser) ||
  languages.find((lang) => lang.value.startsWith(browser.split('-')[0] ?? browser));

const localName = (names: Intl.DisplayNames, code: string) => {
  try {
    return names.of(code)?.split(' (')[0];
  } catch {
    return undefined;
  }
};

export function LanguageOptions() {
  const t = useT();
  const language = useLanguage();

  const [query, setQuery] = useState('');

  const names = new Intl.DisplayNames([language], { type: 'language' });
  const options = languages
    .map((lang) => {
      const percent = completion[lang.value] ?? 0;
      const local = localName(names, lang.value) || lang.name;

      return {
        value: lang.value,
        native: lang.name,
        search: `${lang.name} ${local}`.toLowerCase(),
        name: (
          <>
            {lang.name}{' '}
            {local === lang.name ? (
              <span className="text-[13px] text-muted-foreground">({percent}%)</span>
            ) : (
              <span className="text-[13px] text-muted-foreground">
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
      <Header title={t('settings.language.title')}>
        <Button
          type="linkButton"
          href="https://hosted.weblate.org/new-lang/mue/mue-tab/"
          icon={<ExternalLinkIcon />}
          label={t('settings.language.add_translation')}
        />
      </Header>

      <Group>
        {current && (
          <Row title={t('settings.language.current')} description={current.native}>
            {system && system.value !== language && (
              <Button
                onClick={() => changeLanguage(system.value)}
                icon={<MonitorIcon />}
                label={`${t('settings.language.use_system')} • ${system.name}`}
              />
            )}
          </Row>
        )}

        <SwitchRow name="app.localeFormatting" title={t('settings.language.locale_formatting')} />
      </Group>

      <div className="flex flex-col gap-2.5">
        <SearchInput
          placeholder={t('settings.language.search_placeholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        {shown.length > 0 && (
          <Radio
            name="app.language"
            label={t('settings.language.title')}
            options={shown}
            element=".other"
          />
        )}
      </div>
    </>
  );
}
