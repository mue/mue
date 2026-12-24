import { useRef, type FocusEvent, type KeyboardEvent } from 'react';
import { useStore } from 'zustand';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSettingActions, useWidgetScope } from '@/lib/settings';
import { setRenaming, uiStore } from '@/lib/ui';

export type CardType = 'notes' | 'todo' | 'countdown' | 'pomodoro' | 'news' | 'time' | 'custom';

type Props = { type: CardType; name: string; title: string; fallback: string };

export function CardTitle({ type, name, title, fallback }: Props) {
  const t = useT();
  const id = useWidgetScope();
  const { setSetting } = useSettingActions();
  const renaming = useStore(uiStore, (state) => state.renaming !== null && state.renaming === id);

  const cancelled = useRef(false);

  const finish = (event: FocusEvent<HTMLInputElement>) => {
    if (!cancelled.current) {
      setSetting(`${type}.name`, event.target.value.trim());
    }

    cancelled.current = false;
    setRenaming(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.stopPropagation();
      cancelled.current = event.key === 'Escape';
      event.currentTarget.blur();
    }
  };

  const box =
    'title -mx-1.5 h-7 min-w-0 rounded-[6px] border-0 px-1.5 text-start text-[15px] font-medium text-glass-foreground [font-family:inherit]';

  if (renaming) {
    return (
      <input
        type="text"
        autoFocus
        defaultValue={name}
        placeholder={fallback}
        aria-label={t('widgets.settings.rename')}
        maxLength={60}
        onFocus={(event) => event.target.select()}
        onBlur={finish}
        onKeyDown={onKeyDown}
        className={`${box} flex-1 bg-glass-foreground/10 outline-none placeholder:text-glass-muted`}
      />
    );
  }

  return (
    <Hint label={t('widgets.settings.rename')}>
      <button
        type="button"
        data-card-title
        data-part="title"
        onClick={() => setRenaming(id)}
        className={`${box} cursor-text truncate bg-transparent transition-colors duration-150 hover:bg-glass-foreground/10 focus-visible:ring-2 focus-visible:ring-glass-foreground`}
      >
        {title}
      </button>
    </Hint>
  );
}
