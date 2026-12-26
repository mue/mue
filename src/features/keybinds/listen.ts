import { getSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';
import { editingText } from '@/utils/page/editing-text';

import { KEYBINDS, quickLinkAt } from '@/features/keybinds/actions';
import { comboOf } from '@/features/keybinds/keys';
import { KEYBIND_ACTIONS, type KeybindAction } from '@/features/keybinds/settings';
import { isEditorPath } from '@/features/widgets/editor/route';

const usesKeysItself = (target: EventTarget | null) => {
  return (
    editingText(target) ||
    (target instanceof Element &&
      target.closest('select, [role="menu"], [role="listbox"]') !== null)
  );
};

function worksHere(action: KeybindAction | 'quickLinks') {
  const { dialogs, keybindHelp } = uiStore.getState();
  const path = window.location.hash.slice(1) || '/';

  if (keybindHelp) {
    return action === 'help';
  }

  return dialogs === 0 && (path === '/' || (action === 'settings' && !isEditorPath(path)));
}

function actionFor(combo: string) {
  const action = KEYBIND_ACTIONS.find((name) => getSetting(`keybinds.${name}`) === combo);

  if (action) {
    return worksHere(action) && KEYBINDS[action].available() ? KEYBINDS[action].run : null;
  }

  return /^[1-9]$/.test(combo) && worksHere('quickLinks') ? quickLinkAt(Number(combo) - 1) : null;
}

export function startKeybinds() {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.isComposing) {
      return;
    }

    if (!getSetting('keybinds.enabled') || usesKeysItself(event.target)) {
      return;
    }

    const combo = comboOf(event);
    const run = combo && actionFor(combo);

    if (run) {
      event.preventDefault();
      run();
    }
  };

  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
