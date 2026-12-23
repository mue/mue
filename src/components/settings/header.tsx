import { cn } from 'cn';
import { EyeIcon, EyeOffIcon, FlagIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { mainTitleStyle } from '@/components/classes';
import {
  announce,
  readControl,
  useControlValue,
  writeControl,
} from '@/components/settings/controls/control';
import { Button } from '@/components/ui/button';
import { BUG_REPORT } from '@/config/constants';
import { useT } from '@/lib/i18n';
import type { PathOf } from '@/lib/settings';

import { postEvent } from '@/features/stats/api/stats';

type Props = {
  title: string;
  secondaryTitle?: ReactNode;
  setting?: PathOf<boolean>;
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
  element,
  name,
  visibilityToggle,
  report,
  children,
}: Props) {
  const t = useT();
  const shown = useControlValue<boolean>(setting);

  const toggle = () => {
    if (!setting) {
      return;
    }

    const next = !readControl<boolean>(setting);

    writeControl(setting, next);
    postEvent('setting', `${name ?? setting} ${next ? 'enabled' : 'disabled'}`);
    announce(element);
  };

  return (
    <div className="mb-[15px] flex items-center justify-between">
      <span className={cn(mainTitleStyle, 'mb-0')}>{secondaryTitle || title}</span>

      <div className="flex flex-row items-center justify-center gap-5">
        {visibilityToggle && (
          <Button
            type="settings"
            onClick={toggle}
            icon={shown ? <EyeOffIcon /> : <EyeIcon />}
            label={shown ? t('settings.header.hide') : t('settings.header.show')}
          />
        )}

        {report !== false && (
          <Button
            type="settings"
            onClick={() => window.open(BUG_REPORT + title.split(' ').join('+'), '_blank')}
            icon={<FlagIcon />}
            label={t('settings.header.report_issue')}
          />
        )}

        {children}
      </div>
    </div>
  );
}

export function CustomActions({ children }: { children?: ReactNode }) {
  return children;
}
