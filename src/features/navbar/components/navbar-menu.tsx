import { ImageIcon, QuoteIcon, RefreshCwIcon, RotateCwIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { requestNewBackground, requestNewQuote, uiStore } from '@/lib/ui';

import { backgroundState } from '@/features/background/state';
import { ControlMenu, MenuAction } from '@/features/widgets/components/control-menu';

function RefreshActions() {
  const t = useT();
  const enabled = useSetting('background.enabled');
  const type = useSetting('background.type');
  const quote = useSetting('quote.enabled');
  const favourite = useStore(backgroundState, (state) => state.favourite);

  const background = enabled && type !== 'colour' && !favourite;

  const refreshBoth = () => {
    requestNewQuote();
    requestNewBackground();
  };

  return (
    <>
      {background && (
        <MenuAction
          icon={ImageIcon}
          label={t('navbar.widget.menu.new_background')}
          onSelect={requestNewBackground}
        />
      )}

      {quote && (
        <MenuAction
          icon={QuoteIcon}
          label={t('navbar.widget.menu.new_quote')}
          onSelect={requestNewQuote}
        />
      )}

      {background && quote && (
        <MenuAction
          icon={RefreshCwIcon}
          label={t('navbar.widget.menu.new_both')}
          onSelect={refreshBoth}
        />
      )}

      <MenuAction
        icon={RotateCwIcon}
        label={t('navbar.widget.menu.reload')}
        onSelect={() => window.location.reload()}
      />
    </>
  );
}

const BUTTONS = {
  maximise: { setting: 'navbar.maximise', title: 'navbar.widget.maximise', actions: null },
  apps: { setting: 'navbar.apps.enabled', title: 'navbar.widget.apps.title', actions: null },
  refresh: {
    setting: 'navbar.refresh',
    title: 'navbar.widget.refresh',
    actions: <RefreshActions />,
  },
} as const;

type Props = { button: keyof typeof BUTTONS; children: ReactNode };

export function NavbarMenu({ button, children }: Props) {
  const t = useT();
  const maximised = useStore(uiStore, (state) => state.maximised);
  const { setting, title, actions } = BUTTONS[button];

  const needed = button === 'maximise' && maximised;

  return (
    <ControlMenu
      id="navbar"
      name={t(title)}
      settings={{ label: t('navbar.widget.menu.settings'), path: '/settings/widgets/navbar' }}
      setShown={needed ? undefined : (shown) => setSetting(setting, shown)}
      actions={actions}
    >
      {children}
    </ControlMenu>
  );
}
