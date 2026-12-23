import { EyeOffIcon, LayoutDashboardIcon, SettingsIcon, type LucideIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { useRef, type ReactNode } from 'react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import { KeyHint } from '@/features/keybinds/key-hint';
import type { KeybindAction } from '@/features/keybinds/settings';
import { keepsBrowserMenu } from '@/features/widgets/api/browser-menu';
import { menuContent, menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';
import { editorPath } from '@/features/widgets/editor/route';
import type { ControlId } from '@/features/widgets/settings';

type ActionProps = {
  icon: LucideIcon;
  label: string;
  keybind?: KeybindAction;
  filled?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

export function MenuAction({
  icon: Icon,
  label,
  keybind,
  filled,
  disabled,
  onSelect,
}: ActionProps) {
  return (
    <ContextMenu.Item className={menuEntry} disabled={disabled} onSelect={onSelect}>
      <Icon fill={filled ? 'currentColor' : 'none'} />
      {label}
      {keybind && <KeyHint action={keybind} />}
    </ContextMenu.Item>
  );
}

type Props = {
  id: ControlId;
  name: string;
  settings: { label: string; path: string };
  setShown?: (shown: boolean) => void;
  actions?: ReactNode;
  children: ReactNode;
};

export function ControlMenu({ id, name, settings, setShown, actions, children }: Props) {
  const t = useT();
  const usedKeyboard = useRef(false);

  const hide = (setVisible: (shown: boolean) => void) => {
    setVisible(false);

    toast(t('toasts.hidden', { name }), {
      action: { label: t('widgets.editor.undo'), onClick: () => setVisible(true) },
    });
  };

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild>
        <div
          className="contents"
          onContextMenuCapture={(event) => {
            if (keepsBrowserMenu(event.target)) {
              event.stopPropagation();
            }
          }}
        >
          {children}
        </div>
      </ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content
          className={menuContent}
          collisionPadding={8}
          onKeyDown={() => {
            usedKeyboard.current = true;
          }}
          onPointerMove={() => {
            usedKeyboard.current = false;
          }}
          onCloseAutoFocus={(event) => {
            if (!usedKeyboard.current) {
              event.preventDefault();
            }

            usedKeyboard.current = false;
          }}
        >
          {actions && (
            <>
              {actions}
              <ContextMenu.Separator className={menuSeparator} />
            </>
          )}

          {setShown && (
            <MenuAction
              icon={EyeOffIcon}
              label={t('common.actions.hide')}
              onSelect={() => hide(setShown)}
            />
          )}

          <MenuAction
            icon={LayoutDashboardIcon}
            label={t('widgets.editor.title')}
            onSelect={() => navigate(editorPath(id))}
          />

          <MenuAction
            icon={SettingsIcon}
            label={settings.label}
            onSelect={() => navigate(settings.path)}
          />
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
