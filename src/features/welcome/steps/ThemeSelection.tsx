import { MdAutoAwesome, MdDarkMode, MdLightMode } from 'react-icons/md';
import { cn } from 'cn';
import { useT } from 'contexts';
import { setRawSetting, useRawSetting } from 'lib/settings';
import { loadSettings } from 'utils/settings';
import { Step, choice, chosen } from '../Step';

const appearance = 'modals.main.settings.sections.appearance.theme';
const wide = 'w-1/2 p-[50px] [&_span]:block';

export function ThemeSelection() {
  const t = useT();
  const theme = useRawSetting('theme') || 'auto';

  const change = (value: string) => {
    setRawSetting('theme', value);
    loadSettings(true);
  };

  return (
    <Step
      title={t('modals.welcome.sections.theme.title')}
      subtitle={t('modals.welcome.sections.theme.description')}
    >
      <div className="grid grid-cols-1 grid-rows-[auto_auto]">
        <button
          type="button"
          onClick={() => change('auto')}
          className={cn(choice, '[&_svg]:pe-[5px] [&_svg]:text-[12px]', theme === 'auto' && chosen)}
        >
          <MdAutoAwesome />
          <span>{t(`${appearance}.auto`)}</span>
        </button>
        <div className="mt-[25px] flex justify-between gap-[25px]">
          {(
            [
              ['light', MdLightMode],
              ['dark', MdDarkMode],
            ] as const
          ).map(([value, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => change(value)}
              className={cn(choice, wide, theme === value && chosen)}
            >
              <Icon />
              <span>{t(`${appearance}.${value}`)}</span>
            </button>
          ))}
        </div>
      </div>
      <span className="title">{t('modals.welcome.tip')}</span>
      <span className="subtitle">{t('modals.welcome.sections.theme.tip')}</span>
    </Step>
  );
}
