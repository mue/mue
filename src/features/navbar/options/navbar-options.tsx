import type { ReactNode } from 'react';
import { MdAssignment, MdChecklist, MdCropFree, MdOutlineApps, MdRefresh } from 'react-icons/md';
import { cn } from 'cn';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Action, Content, Row } from '@/components/settings/settings-item';
import variables from '@/config/variables';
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
    variables.stats.postEvent('setting', `${setting} ${enabled ? 'disabled' : 'enabled'}`);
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
      label: t('modals.main.settings.sections.background.buttons.view'),
    },
    {
      icon: <MdAssignment />,
      setting: 'notesEnabled',
      label: t('modals.main.settings.sections.appearance.navbar.notes'),
    },
    { icon: <MdChecklist />, setting: 'todoEnabled', label: t('widgets.navbar.todo.title') },
    {
      icon: <MdRefresh />,
      setting: 'refresh',
      label: t('modals.main.settings.sections.appearance.navbar.refresh'),
    },
    { icon: <MdOutlineApps />, setting: 'appsEnabled', label: t('widgets.navbar.apps.title') },
  ];

  const background = t('modals.main.settings.sections.background.title');
  const quote = t('modals.main.settings.sections.quote.title');

  return (
    <>
      <Header title={t('modals.main.settings.sections.appearance.navbar.title')} setting="navbar" />
      <Row>
        <Content
          title={t('modals.main.settings.additional_settings')}
          subtitle={t('modals.main.settings.sections.appearance.navbar.additional')}
        />
        <Action>
          <Checkbox
            name="navbarHover"
            text={t('modals.main.settings.sections.appearance.navbar.hover')}
          />
        </Action>
      </Row>
      <Row>
        <Content title={t('modals.main.settings.sections.appearance.navbar.widgets')} />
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
          title={t('modals.main.settings.sections.appearance.navbar.refresh')}
          subtitle={t('modals.main.settings.sections.appearance.navbar.refresh_subtitle')}
        />
        <Action>
          <Dropdown
            name="refreshOption"
            items={[
              {
                value: 'page',
                text: t('modals.main.settings.sections.appearance.navbar.refresh_options.page'),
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
