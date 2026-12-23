import type { ReactNode } from 'react';
import { MdAssignment, MdChecklist, MdCropFree, MdOutlineApps, MdRefresh } from 'react-icons/md';
import { cn } from 'cn';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Action, Content, Row } from '@/components/settings/settings-item';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { AppsOptions } from '@/features/navbar/options/apps-options';

const section = 'modals.main.settings.sections.appearance.navbar';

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
    EventBus.emit('refresh', 'navbar');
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
    { icon: <MdAssignment />, setting: 'notesEnabled', label: t(`${section}.notes`) },
    { icon: <MdChecklist />, setting: 'todoEnabled', label: t('widgets.navbar.todo.title') },
    { icon: <MdRefresh />, setting: 'refresh', label: t(`${section}.refresh`) },
    { icon: <MdOutlineApps />, setting: 'appsEnabled', label: t('widgets.navbar.apps.title') },
  ];

  const background = t('modals.main.settings.sections.background.title');
  const quote = t('modals.main.settings.sections.quote.title');

  return (
    <>
      <Header title={t(`${section}.title`)} setting="navbar" category="widgets" />
      <Row>
        <Content
          title={t('modals.main.settings.additional_settings')}
          subtitle={t(`${section}.additional`)}
        />
        <Action>
          <Checkbox name="navbarHover" text={t(`${section}.hover`)} category="navbar" />
        </Action>
      </Row>
      <Row>
        <Content title={t(`${section}.widgets`)} />
        <Action>
          <div className="flex flex-row gap-2.5">
            {buttons.map((button) => (
              <NavbarButton key={button.setting} {...button} />
            ))}
          </div>
        </Action>
      </Row>
      <Row inactive={!refresh}>
        <Content title={t(`${section}.refresh`)} subtitle={t(`${section}.refresh_subtitle`)} />
        <Action>
          <Dropdown
            name="refreshOption"
            category="navbar"
            items={[
              { value: 'page', text: t(`${section}.refresh_options.page`) },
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
