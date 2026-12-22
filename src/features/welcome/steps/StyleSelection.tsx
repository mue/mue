import { MdArchive, MdOutlineWhatshot } from 'react-icons/md';
import { cn } from 'cn';
import { useT } from 'contexts';
import { setRawSetting, useRawSetting } from 'lib/settings';
import { Step, choice, chosen } from '../Step';

const section = 'modals.welcome.sections.style';
const styles = [
  ['legacy', MdArchive, 'legacy'],
  ['new', MdOutlineWhatshot, 'modern'],
] as const;

export function StyleSelection() {
  const t = useT();
  const current = useRawSetting('widgetStyle') || 'new';

  return (
    <Step title={t(`${section}.title`)} subtitle={t(`${section}.description`)}>
      <div className="grid grid-cols-1 grid-rows-[auto_auto]">
        <div className="mt-[25px] flex justify-between gap-[25px]">
          {styles.map(([value, Icon, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setRawSetting('widgetStyle', value)}
              className={cn(choice, 'w-1/2 p-[50px] [&_span]:block', current === value && chosen)}
            >
              <Icon />
              <span>{t(`${section}.${label}`)}</span>
            </button>
          ))}
        </div>
      </div>
    </Step>
  );
}
