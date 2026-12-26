import { ImageIcon, QuoteIcon, RefreshCwIcon, RotateCwIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { backgroundState } from '@/features/background/state';
import { MenuAction } from '@/features/widgets/components/menus/control-menu';
import { menuSeparator } from '@/features/widgets/components/menus/menu-classes';

export function RefreshMenu() {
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
          label={t('refresh.widget.new_background')}
          keybind="newBackground"
          onSelect={requestNewBackground}
        />
      )}

      {quote && (
        <MenuAction
          icon={QuoteIcon}
          label={t('refresh.widget.new_quote')}
          keybind="newQuote"
          onSelect={requestNewQuote}
        />
      )}

      {background && quote && (
        <MenuAction
          icon={RefreshCwIcon}
          label={t('refresh.widget.new_both')}
          onSelect={refreshBoth}
        />
      )}

      <MenuAction
        icon={RotateCwIcon}
        label={t('refresh.widget.reload')}
        onSelect={() => window.location.reload()}
      />

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
