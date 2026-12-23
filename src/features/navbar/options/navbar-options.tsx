import { cn } from 'cn';
import {
  ClipboardListIcon,
  LayoutGridIcon,
  ListChecksIcon,
  MaximizeIcon,
  RefreshCwIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { useControlValue, useWriteControl } from '@/components/settings/controls/control';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { ReportButton } from '@/components/settings/report-button';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, type PathOf } from '@/lib/settings';

import { AppsOptions } from '@/features/navbar/options/apps-options';
import { postEvent } from '@/features/stats/api/stats';

function NavbarButton({
  icon,
  setting,
  label,
}: {
  icon: ReactNode;
  setting: PathOf<boolean>;
  label: string;
}) {
  const enabled = useControlValue<boolean>(setting);
  const writeControl = useWriteControl();

  const toggle = () => {
    writeControl(setting, !enabled);
    postEvent('setting', `${setting} ${enabled ? 'disabled' : 'enabled'}`);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={cn(
        'flex h-[72px] min-w-[84px] flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border-0 px-2 text-center text-[13px] font-medium transition-colors duration-150 [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring [&_svg]:text-[18px]',
        enabled
          ? 'bg-brand/12 text-foreground ring-1 ring-brand [&_svg]:text-brand-ink'
          : 'bg-muted text-muted-foreground hover:text-foreground',
      )}
    >
      {icon}
      {label}
    </button>
  );
}

export function NavbarOptions() {
  const t = useT();
  const refresh = useSetting('navbar.refresh');
  const apps = useSetting('navbar.apps.enabled');

  const buttons: { icon: ReactNode; setting: PathOf<boolean>; label: string }[] = [
    {
      icon: <MaximizeIcon />,
      setting: 'navbar.maximise',
      label: t('navbar.widget.maximise'),
    },
    {
      icon: <ClipboardListIcon />,
      setting: 'navbar.notes.enabled',
      label: t('navbar.settings.notes'),
    },
    {
      icon: <ListChecksIcon />,
      setting: 'navbar.todo.enabled',
      label: t('navbar.widget.todo.title'),
    },
    {
      icon: <RefreshCwIcon />,
      setting: 'navbar.refresh',
      label: t('navbar.settings.refresh.title'),
    },
    {
      icon: <LayoutGridIcon />,
      setting: 'navbar.apps.enabled',
      label: t('navbar.widget.apps.title'),
    },
  ];

  const background = t('background.settings.title');
  const quote = t('quote.settings.title');
  const title = t('navbar.settings.title');
  const refreshTitle = t('navbar.settings.refresh.title');

  return (
    <>
      <Header title={title}>
        <ReportButton title={title} />
      </Header>

      <Group>
        <Row stacked title={t('navbar.settings.widgets')}>
          <div className="flex flex-wrap gap-2">
            {buttons.map((button) => (
              <NavbarButton key={button.setting} {...button} />
            ))}
          </div>
        </Row>

        <SwitchRow name="navbar.hover" title={t('navbar.settings.hover')} />

        <Row
          title={refreshTitle}
          description={t('navbar.settings.refresh.description')}
          inactive={!refresh}
        >
          <Dropdown
            label={refreshTitle}
            name="navbar.refreshOption"
            items={[
              { value: 'page', text: t('navbar.settings.refresh.options.page') },
              { value: 'background', text: background },
              { value: 'quote', text: quote },
              { value: 'quotebackground', text: `${quote} + ${background}` },
            ]}
          />
        </Row>
      </Group>

      <AppsOptions appsEnabled={apps} />
    </>
  );
}
