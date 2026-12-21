import type { ComponentType, ReactNode } from 'react';
import { MdFlag, MdOutlineVisibility, MdOutlineVisibilityOff } from 'react-icons/md';
import { Button as LegacyButton } from 'components/Elements';
import variables from 'config/variables';
import { useT } from 'contexts';
import { setRawSetting, useRawSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}>;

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
    <div className="modalHeader">
      <span className="mainTitle">{secondaryTitle || title}</span>
      <div className="headerActions">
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
