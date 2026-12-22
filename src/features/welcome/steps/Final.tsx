import { useT } from 'contexts';
import languages from '@/i18n/languages.json';
import { useRawSetting } from 'lib/settings';
import { Step, choice } from '../Step';
import type { ImportedSetting } from './ImportSettings';

type Props = { goTo: (step: number) => void; imported: ImportedSetting[] };

export function Final({ goTo, imported }: Props) {
  const t = useT();
  const language = useRawSetting('language');
  const theme = useRawSetting('theme');

  const rows = [
    {
      step: 1,
      text: `${t('modals.main.settings.sections.language.title')}: ${languages.find((lang) => lang.value === language)?.name ?? ''}`,
    },
    {
      step: 3,
      text: `${t('modals.main.settings.sections.appearance.theme.title')}: ${t(`modals.main.settings.sections.appearance.theme.${theme}`)}`,
    },
    ...(imported.length
      ? [
          {
            step: 2,
            text: `${t('modals.welcome.sections.final.imported', { amount: imported.length })} `,
          },
        ]
      : []),
  ];

  return (
    <Step
      title={t('modals.welcome.sections.final.title')}
      subtitle={t('modals.welcome.sections.final.description')}
    >
      <span className="title">{t('modals.welcome.sections.final.changes')}</span>
      <span className="subtitle">{t('modals.welcome.sections.final.changes_description')}</span>
      <div className="grid grid-cols-1 grid-rows-[auto_auto]">
        {rows.map(({ step, text }) => (
          <button key={step} type="button" onClick={() => goTo(step)} className={choice}>
            <span>{text}</span>
          </button>
        ))}
      </div>
    </Step>
  );
}
