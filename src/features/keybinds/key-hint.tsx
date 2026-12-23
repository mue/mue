import { cn } from 'cn';

import { useSetting } from '@/lib/settings';

import { comboText } from '@/features/keybinds/keys';
import type { KeybindAction } from '@/features/keybinds/settings';

export function KeyHint({ action, className }: { action: KeybindAction; className?: string }) {
  const enabled = useSetting('keybinds.enabled');
  const combo = useSetting(`keybinds.${action}`);

  if (!enabled || !combo) {
    return null;
  }

  return (
    <kbd
      aria-hidden="true"
      className={cn(
        'ms-auto ps-4 text-[12px] text-muted-foreground [font-family:inherit]',
        className,
      )}
    >
      {comboText(combo)}
    </kbd>
  );
}
