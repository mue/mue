import type { ReactNode } from 'react';
import { MdAssignment, MdChecklist, MdCropFree, MdOutlineApps, MdRefresh } from 'react-icons/md';
import { cn } from 'cn';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import { AppsOptions } from '@/features/navbar/options/apps-options';

function NavbarButton({
  icon,
  setting,
  label,
}: {
  icon: ReactNode;
  setting: string;
  label: string;
}) {
  const enabled = useRawSetting(setting) === 'true';

  const toggle = () => {
    setRawSetting(setting, String(!enabled));
    postEvent('setting', `${setting} ${enabled ? 'disabled' : 'enabled'}`);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={cn(
        'group/nav mt-0! flex h-[70px] w-[70px]! cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[12px] border-0 p-[5px] text-center font-[inherit] text-glass-foreground outline-none',
        enabled
          ? 'bg-modal-active shadow-[0_0_0_1px_var(--glass-button-hover)] hover:bg-modal'
          : 'bg-modal shadow-[0_0_0_1px_var(--modal-active)] hover:bg-modal-active',
      )}
    >
      <span
        className={cn(
          'flex rounded-full p-[5px] text-glass-foreground [&_svg]:size-[1em]',
          enabled
            ? 'bg-[linear-gradient(238.7deg,#ff5c25_13.8%,#d21a11_49.49%,#ff456e_87.48%)]'
            : 'bg-[linear-gradient(#fff,#ddd)] shadow-[0_0_0_1px_var(--glass-ring)] dark:bg-[linear-gradient(#0e1013,#322a2a)]',
        )}
      >
        {icon}
      </span>
      <span className="text-[12px] text-glass-muted">{label}</span>
    </button>
  );
}

export function NavbarOptions() {
  const t = useT();
  const refresh = useRawSetting('refresh') === 'true';
  const apps = useRawSetting('appsEnabled') === 'true';

  const buttons = [
    {
      icon: <MdCropFree />,
      setting: 'view',
      label: t('background.settings.buttons.view'),
    },
    {
      icon: <MdAssignment />,
      setting: 'notesEnabled',
      label: t('navbar.settings.notes'),
    },
    { icon: <MdChecklist />, setting: 'todoEnabled', label: t('navbar.widget.todo.title') },
    {
      icon: <MdRefresh />,
      setting: 'refresh',
      label: t('navbar.settings.refresh.title'),
    },
    { icon: <MdOutlineApps />, setting: 'appsEnabled', label: t('navbar.widget.apps.title') },
  ];

  const background = t('background.settings.title');
  const quote = t('quote.settings.title');

  return (
    <>
      <Header title={t('navbar.settings.title')} setting="navbar" />
      <Row>
        <Content
          title={t('settings.controls.additional_settings')}
          subtitle={t('navbar.settings.additional')}
        />
        <Action>
          <Checkbox name="navbarHover" text={t('navbar.settings.hover')} />
        </Action>
      </Row>
      <Row>
        <Content title={t('navbar.settings.widgets')} />
        <Action>
          <div className="flex flex-row gap-2.5">
            {buttons.map((button) => (
              <NavbarButton key={button.setting} {...button} />
            ))}
          </div>
        </Action>
      </Row>
      <Row inactive={!refresh}>
        <Content
          title={t('navbar.settings.refresh.title')}
          subtitle={t('navbar.settings.refresh.description')}
        />
        <Action>
          <Dropdown
            name="refreshOption"
            items={[
              {
                value: 'page',
                text: t('navbar.settings.refresh.options.page'),
              },
              { value: 'background', text: background },
              { value: 'quote', text: quote },
              { value: 'quotebackground', text: `${quote} + ${background}` },
            ]}
          />
        </Action>
      </Row>
      <AppsOptions appsEnabled={apps} />
    </>
  );
}

export default NavbarOptions;
