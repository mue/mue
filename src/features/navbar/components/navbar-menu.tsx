import {
  CopyIcon,
  EraserIcon,
  ImageIcon,
  ListXIcon,
  QuoteIcon,
  RefreshCwIcon,
  RotateCwIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { requestNewBackground, requestNewQuote, uiStore } from '@/lib/ui';

import { backgroundState } from '@/features/background/state';
import { postEvent } from '@/features/stats/api/stats';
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

function NotesActions() {
  const t = useT();
  const notes = useSetting('navbar.notes.text');

  const copy = () => {
    postEvent('feature', 'Notes copied');
    navigator.clipboard.writeText(notes);
    toast(t('toasts.notes_copied'));
  };

  const clear = () => {
    setSetting('navbar.notes.text', '');

    toast(t('toasts.notes_cleared'), {
      action: {
        label: t('widgets.editor.undo'),
        onClick: () => setSetting('navbar.notes.text', notes),
      },
    });
  };

  return (
    <>
      <MenuAction
        icon={CopyIcon}
        label={t('navbar.widget.menu.copy_notes')}
        disabled={!notes}
        onSelect={copy}
      />

      <MenuAction
        icon={EraserIcon}
        label={t('navbar.widget.menu.clear_notes')}
        disabled={!notes}
        onSelect={clear}
      />
    </>
  );
}

function TodoActions() {
  const t = useT();
  const items = useSetting('navbar.todo.items');

  const clear = () => {
    setSetting(
      'navbar.todo.items',
      items.filter(({ done }) => !done),
    );

    toast(t('toasts.todo_cleared'), {
      action: {
        label: t('widgets.editor.undo'),
        onClick: () => setSetting('navbar.todo.items', items),
      },
    });
  };

  return (
    <MenuAction
      icon={ListXIcon}
      label={t('navbar.widget.menu.clear_completed')}
      disabled={!items.some(({ done }) => done)}
      onSelect={clear}
    />
  );
}

const BUTTONS = {
  maximise: { setting: 'navbar.maximise', title: 'navbar.widget.maximise', actions: null },
  notes: {
    setting: 'navbar.notes.enabled',
    title: 'navbar.widget.notes.title',
    actions: <NotesActions />,
  },
  todo: {
    setting: 'navbar.todo.enabled',
    title: 'navbar.widget.todo.title',
    actions: <TodoActions />,
  },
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
