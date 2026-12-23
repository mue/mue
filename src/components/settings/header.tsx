import type { ReactNode } from 'react';
import { MdFlag, MdOutlineVisibility, MdOutlineVisibilityOff } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { mainTitleStyle } from '@/components/classes';
import { cn } from 'cn';

type Props = {
  title: string;
  secondaryTitle?: ReactNode;
  setting?: string;
  category?: string;
  element?: string;
  name?: string;
  visibilityToggle?: boolean;
  report?: boolean;
  children?: ReactNode;
};

export function Header({
  title,
  secondaryTitle,
  setting,
  category,
  element,
  name,
  visibilityToggle,
  report,
  children,
}: Props) {
  const t = useT();
  const shown = useRawSetting(setting ?? '') === 'true';

  const toggle = () => {
    if (!setting) return;
    const next = localStorage.getItem(setting) !== 'true';
    setRawSetting(setting, String(next));
    variables.stats.postEvent('setting', `${name ?? setting} ${next ? 'enabled' : 'disabled'}`);
    EventBus.emit('toggle', setting);

    if (element && !document.querySelector(element)) {
      localStorage.setItem('showReminder', 'true');
      EventBus.emit('showReminder');
      return;
    }

    EventBus.emit('refresh', category);
  };

  return (
    <div className="mb-[15px] flex items-center justify-between">
      <span className={cn(mainTitleStyle, 'mb-0')}>{secondaryTitle || title}</span>
      <div className="flex flex-row items-center justify-center gap-5">
        {visibilityToggle && (
          <Button
            type="settings"
            onClick={toggle}
            icon={shown ? <MdOutlineVisibilityOff /> : <MdOutlineVisibility />}
            label={
              shown
                ? t('modals.main.settings.sections.header.hide')
                : t('modals.main.settings.sections.header.show')
            }
          />
        )}
        {report !== false && (
          <Button
            type="settings"
            onClick={() =>
              window.open(variables.constants.BUG_REPORT + title.split(' ').join('+'), '_blank')
            }
            icon={<MdFlag />}
            label={t('modals.main.settings.sections.header.report_issue')}
          />
        )}
        {children}
      </div>
    </div>
  );
}

export default Header;

export function CustomActions({ children }: { children?: ReactNode }) {
  return children;
}
