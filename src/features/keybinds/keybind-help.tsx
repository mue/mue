import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { modalFooter, smallModal, titleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';
import { setKeybindHelp, uiStore } from '@/lib/ui';

import { KEYBINDS, quickLinkAt } from '@/features/keybinds/actions';
import { comboText } from '@/features/keybinds/keys';
import { KEYBIND_ACTIONS } from '@/features/keybinds/settings';

function KeybindList() {
  const t = useT();

  const rows = KEYBIND_ACTIONS.filter((action) => KEYBINDS[action].available())
    .map((action) => ({
      name: t(`settings.keybinds.actions.${action}`),
      keys: comboText(getSetting(`keybinds.${action}`)),
    }))
    .filter(({ keys }) => keys);

  if (quickLinkAt(0)) {
    rows.unshift({ name: t('settings.keybinds.quick_links.title'), keys: '1 - 9' });
  }

  rows.push({
    name: t('settings.keybinds.browser_menu.title'),
    keys: t('settings.keybinds.browser_menu.keys'),
  });

  return (
    <dl className="m-0 flex flex-col gap-2.5">
      {rows.map(({ name, keys }) => (
        <div key={name} className="flex items-center justify-between gap-4 text-[14px]">
          <dt>{name}</dt>

          <dd className="m-0">
            <kbd className="inline-block min-w-7 rounded-[6px] bg-muted px-2 py-1 text-center text-[13px] ring-1 ring-border [font-family:inherit]">
              {keys}
            </kbd>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function KeybindHelp() {
  const t = useT();
  const open = useStore(uiStore, (state) => state.keybindHelp);

  const [leaving, setLeaving] = useState(false);

  const title = t('settings.keybinds.title');

  const keepFocus = (event: Event) => {
    event.preventDefault();
    setLeaving(false);
  };

  const close = () => setKeybindHelp(false);

  const change = () => {
    setLeaving(true);
    close();
    navigate('/settings/general/keybinds');
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      {...(leaving && { onCloseAutoFocus: keepFocus })}
    >
      <div className={smallModal}>
        <span className={titleStyle}>{title}</span>
        <KeybindList />

        <div className={modalFooter}>
          <Button onClick={change} label={t('settings.keybinds.change')} />
        </div>
      </div>
    </Modal>
  );
}
