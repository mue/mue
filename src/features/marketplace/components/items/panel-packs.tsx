import { IconButton } from '@mue/ui/button';
import { Menu } from '@mue/ui/menu';
import { cn } from 'cn';
import {
  ChevronRightIcon,
  CompassIcon,
  EllipsisIcon,
  SettingsIcon,
  Trash2Icon,
} from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { panelRows } from '@/components/classes';
import { useT } from '@/lib/i18n';

import { ItemControl } from '@/features/marketplace/components/items/item-control';
import { ItemTitle } from '@/features/marketplace/components/items/item-title';
import { PackTile } from '@/features/marketplace/components/packs/pack-icon';
import { hasPackSettings, isPackEnabled, packId, useLibrary } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Actions = {
  onOpen: (item: MarketplaceItem) => void;
  onUninstall: (item: MarketplaceItem) => void;
  onSettings?: (item: MarketplaceItem) => void;
};

type Props = Actions & { items: MarketplaceItem[]; category: 'quote_packs' | 'photo_packs' };

function PackRow({ item, onOpen, onUninstall, onSettings }: Actions & { item: MarketplaceItem }) {
  const t = useT();
  const enabled = useLibrary((library) => isPackEnabled(item, library));

  const settings =
    onSettings && hasPackSettings(item)
      ? [
          {
            label: t('app.tabs.settings'),
            icon: <SettingsIcon />,
            onSelect: () => onSettings(item),
          },
        ]
      : [];

  return (
    <li className="group/card relative flex items-center gap-3 px-3 py-2.5">
      <PackTile item={item} dimmed={!enabled} />

      <div className={cn('min-w-0 flex-1', !enabled && 'text-muted-foreground')}>
        <ItemTitle item={item} inList={false} onOpen={onOpen} />
      </div>

      <div className="relative z-1 flex shrink-0 items-center gap-1">
        <Menu
          trigger={
            <IconButton
              variant="ghost"
              size="sm"
              label={`${t('marketplace.library.more')}: ${packTitle(item)}`}
              tooltip={false}
            >
              <EllipsisIcon />
            </IconButton>
          }
          items={[
            ...settings,
            {
              label: t('common.actions.remove'),
              icon: <Trash2Icon />,
              destructive: true,
              onSelect: () => onUninstall(item),
            },
          ]}
        />

        <ItemControl item={item} />
      </div>
    </li>
  );
}

export function PanelPacks({ items, category, ...actions }: Props) {
  const t = useT();

  return (
    <ul className={panelRows}>
      {items.map((item) => (
        <PackRow key={packId(item)} item={item} {...actions} />
      ))}

      <li>
        <button
          type="button"
          onClick={() => navigate(`/discover/${category}`)}
          className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-b-(--radius-panel) border-0 bg-transparent px-3 text-start text-[13px] font-semibold text-inherit hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex w-12 shrink-0 justify-center">
            <CompassIcon className="size-5" aria-hidden />
          </span>

          <span className="min-w-0 flex-1">{t('marketplace.shelf.discover_more')}</span>
          <ChevronRightIcon className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden />
        </button>
      </li>
    </ul>
  );
}
