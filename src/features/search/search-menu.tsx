import { ClipboardPasteIcon, SearchIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';

import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { search } from '@/features/search/api';
import { postEvent } from '@/features/stats/api/stats';
import { MenuAction } from '@/features/widgets/components/menus/control-menu';
import { menuSeparator } from '@/features/widgets/components/menus/menu-classes';

export function SearchMenu() {
  const t = useT();
  const scope = useWidgetScope();
  const newTab = useSetting('search.newTab');

  const withClipboard = async (onText: (text: string) => void) => {
    try {
      const text = (await navigator.clipboard.readText()).trim();

      if (text) {
        onText(text);
      }
    } catch {
      toast(t('toasts.clipboard_blocked'));
    }
  };

  const paste = (text: string) => {
    const input = document.querySelector<HTMLInputElement>(
      `[data-widget="${scope}"] input[data-widget-menu]`,
    );

    if (input) {
      input.value = text;
      input.focus();
    }
  };

  const pasteAndSearch = (text: string) => {
    postEvent('feature', 'Search');
    search(text, newTab);
  };

  return (
    <>
      <MenuAction
        icon={ClipboardPasteIcon}
        label={t('search.widget.paste')}
        onSelect={() => withClipboard(paste)}
      />

      <MenuAction
        icon={SearchIcon}
        label={t('search.widget.paste_and_search')}
        onSelect={() => withClipboard(pasteAndSearch)}
      />

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
