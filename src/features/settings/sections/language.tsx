import { cn } from 'cn';
import { ExternalLinkIcon, SearchXIcon } from 'lucide-react';
import { useState } from 'react';

import { useChoice } from '@/components/settings/controls/choice';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useLanguage, useT } from '@/lib/i18n';
import { formatNumber, formatPercentage } from '@/utils/format-number';

import {
  allLanguages,
  isReadable,
  translatedName,
  suggestedLanguages,
  type Language,
} from '@/features/settings/api/languages';

const WEBLATE = 'https://hosted.weblate.org';

const suggested = suggestedLanguages(navigator.languages);
const others = allLanguages.filter((language) => !suggested.includes(language));

const groups = [
  { title: 'settings.language.suggested', languages: suggested },
  { title: 'settings.language.all', languages: others.filter(({ started }) => started) },
  {
    title: 'settings.language.starting',
    description: 'settings.language.starting_description',
    languages: others.filter(({ started }) => !started),
  },
] as const;

const percentage = ({ percent }: Language, locale: string | null) => {
  return formatPercentage(Math.max(percent, 1) / 100, locale);
};

function CurrentLanguage({ language }: { language: Language }) {
  const t = useT();
  const locale = useNumberLocale();
  const { native, percent } = language;

  const complete = percent >= 100;

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div className="min-w-0">
          <div className="text-[20px] leading-[1.3] font-semibold text-foreground">
            <bdi>{native}</bdi>
          </div>

          <div className="mt-0.5 text-[13px] text-muted-foreground">
            {complete
              ? t('settings.language.complete')
              : t('settings.language.partial', { percent: percentage(language, locale) })}
          </div>
        </div>

        {!complete && (
          <Button
            type="linkButton"
            href={`${WEBLATE}/projects/mue/`}
            icon={<ExternalLinkIcon />}
            label={t('settings.language.improve')}
          />
        )}
      </div>

      {!complete && (
        <div
          role="progressbar"
          aria-label={native}
          aria-valuenow={Math.round(percent)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}

function LanguageList({ label, languages }: { label: string; languages: Language[] }) {
  const display = useLanguage();
  const locale = useNumberLocale();
  const [value, select] = useChoice({ name: 'app.language' });

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-px overflow-hidden rounded-[12px] bg-border ring-1 ring-border sm:grid-cols-2"
    >
      {languages.map((language) => {
        const { code, native } = language;
        const name = isReadable(code, display) ? '' : translatedName(code, display);
        const selected = value === code;

        return (
          <label
            key={code}
            className="relative flex min-h-14 cursor-pointer items-center gap-3 bg-card px-4 py-2 hover:bg-secondary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset sm:last:odd:col-span-2"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-foreground">
                <bdi lang={code}>{native}</bdi>
              </span>

              {name && <span className="block text-[13px] text-muted-foreground">{name}</span>}
            </span>

            <span className="text-[13px] text-muted-foreground tabular-nums">
              {percentage(language, locale)}
            </span>

            <input
              type="radio"
              name="app.language"
              value={code}
              checked={selected}
              onChange={() => select(code)}
              className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
            />

            <span
              className={cn(
                'pointer-events-none box-border grid size-[18px] shrink-0 place-items-center rounded-full border-2 border-solid transition-colors duration-150',
                selected ? 'border-brand' : 'border-input',
              )}
            >
              {selected && <span className="size-2 rounded-full bg-brand" />}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function LanguageOptions() {
  const t = useT();
  const display = useLanguage();
  const locale = useNumberLocale();

  const [query, setQuery] = useState('');

  const current = allLanguages.find(({ code }) => code === display);
  const needle = query.trim().toLowerCase();

  const results = allLanguages.filter(({ code, native }) => {
    return [native, translatedName(code, display), translatedName(code, 'en'), code].some((name) =>
      name.toLowerCase().includes(needle),
    );
  });

  return (
    <>
      <Header title={t('settings.language.title')} />

      <Group>
        {current && <CurrentLanguage language={current} />}

        <SwitchRow
          name="app.localeFormatting"
          title={t('settings.language.locale_formatting')}
          description={t('settings.language.example', { number: formatNumber(1234567, locale) })}
        />
      </Group>

      <div className="flex">
        <SearchInput
          placeholder={t('settings.language.search_placeholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {needle && results.length > 0 && (
        <LanguageList label={t('settings.language.title')} languages={results} />
      )}

      {needle && results.length === 0 && (
        <EmptyState
          icon={<SearchXIcon />}
          title={t('settings.language.no_results')}
          description={t('settings.language.no_results_description')}
        />
      )}

      {!needle &&
        groups.map(
          (group) =>
            group.languages.length > 0 && (
              <div key={group.title} className="flex flex-col gap-2.5">
                <Group
                  title={t(group.title)}
                  description={'description' in group && t(group.description)}
                />

                <LanguageList label={t(group.title)} languages={group.languages} />
              </div>
            ),
        )}

      <Group>
        <Row
          title={t('settings.language.missing')}
          description={t('settings.language.missing_description')}
        >
          <Button
            type="linkButton"
            href={`${WEBLATE}/new-lang/mue/mue-tab/`}
            icon={<ExternalLinkIcon />}
            label={t('settings.language.add_translation')}
          />
        </Row>
      </Group>
    </>
  );
}
