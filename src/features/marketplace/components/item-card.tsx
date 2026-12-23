import { IconButton } from '@mue/ui/button';
import { PackCard, packTitleStyles } from '@mue/ui/pack-card';
import { cn } from 'cn';
import { FileUpIcon, PlusIcon, SettingsIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { Switch } from '@/components/settings/controls/switch';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { ItemSettingsModal } from '@/features/marketplace/components/item-settings-modal';
import { packArt, PackTile } from '@/features/marketplace/components/pack-icon';
import {
  getLibrary,
  hasPackSettings,
  isPackEnabled,
  packId,
  updateLibrary,
  useLibrary,
} from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';

export type CardProps = {
  item: MarketplaceItem;
  view?: 'grid' | 'list';
  onOpen: (item: MarketplaceItem) => void;
  onInstall?: (item: MarketplaceItem) => void;
  onUninstall?: (type: string, name: string) => void;
  onTogglePack?: (enabled: boolean) => void;
};

const describeContents = (t: ReturnType<typeof useT>, item: MarketplaceItem) => {
  if (item.api_enabled) {
    return t('marketplace.live');
  }

  switch (typeKeys[item.type]) {
    case 'photo_packs':
      return t('background.settings.source.photo_count', {
        count: item.photos?.length ?? item.item_count ?? 0,
      });
    case 'quote_packs':
      return t('quote.settings.quote_count', {
        count: item.quotes?.length ?? item.item_count ?? 0,
      });
    case 'preset_settings':
      return t('marketplace.setting_count', {
        count: item.settings ? Object.keys(item.settings).length : (item.item_count ?? 0),
      });
    default:
      return null;
  }
};

export function ItemCard({
  item,
  view = 'grid',
  onOpen,
  onInstall,
  onUninstall,
  onTogglePack,
}: CardProps) {
  const t = useT();
  const enabled = useLibrary((library) => isPackEnabled(item, library));

  const [settingsOpen, setSettingsOpen] = useState(false);

  const id = packId(item);
  const name = item.display_name || item.name;
  const type = typeKeys[item.type];

  const list = view === 'list';
  const dimmed = !!onUninstall && !enabled;
  const hasSettings = !!onUninstall && hasPackSettings(item);

  const author = item.author && t('marketplace.by', { author: item.author });
  const caption = [type && t(`marketplace.types.${type}`), describeContents(t, item)]
    .filter(Boolean)
    .join(' · ');

  const toggle = async (next: boolean) => {
    updateLibrary({ enabled: { ...getLibrary().enabled, [id]: next } });
    onTogglePack?.(next);

    if (next && item.type === 'photos' && item.api_enabled) {
      await refreshAPIPackCache(id);
    }
  };

  const title = item.sideload ? (
    <span className="flex min-w-0 items-center gap-1.5 text-[15px] leading-snug font-semibold">
      <span className="truncate">{name}</span>

      <Hint label={t('marketplace.library.sideload.title')}>
        <span className="relative z-1 grid shrink-0 text-[14px] text-muted-foreground">
          <FileUpIcon aria-hidden />
          <span className="sr-only">{t('marketplace.library.sideload.title')}</span>
        </span>
      </Hint>
    </span>
  ) : (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={cn(packTitleStyles, list && 'block max-w-full truncate')}
    >
      {name}
    </button>
  );

  const actions = onUninstall && (
    <>
      {hasSettings && (
        <Hint label={t('app.tabs.settings')}>
          <IconButton
            variant="ghost"
            size="sm"
            label={t('app.tabs.settings')}
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon />
          </IconButton>
        </Hint>
      )}

      <Hint label={t('common.actions.remove')}>
        <IconButton
          variant="ghost"
          size="sm"
          label={t('common.actions.remove')}
          onClick={() => onUninstall(item.type, item.name)}
        >
          <Trash2Icon />
        </IconButton>
      </Hint>
    </>
  );

  const settings = hasSettings && (
    <ItemSettingsModal
      pack={item}
      isOpen={settingsOpen}
      onClose={() => setSettingsOpen(false)}
      isEnabled={enabled}
    />
  );

  if (list) {
    return (
      <li className="group/card relative flex items-center gap-3.5 px-4 py-3">
        <PackTile item={item} dimmed={dimmed} />

        <div className={cn('min-w-0 flex-1', dimmed && 'text-muted-foreground')}>
          {title}

          <p className="m-0 truncate text-[13px] text-muted-foreground">
            {[author, caption].filter(Boolean).join(' · ')}
          </p>
        </div>

        {actions && (
          <div className="relative z-1 flex shrink-0 items-center gap-1">
            {actions}

            <span className="ms-2 flex">
              <Switch label={name} value={enabled} onChange={toggle} />
            </span>
          </div>
        )}

        {settings}
      </li>
    );
  }

  const addLabel = `${t('common.actions.add')}: ${name}`;

  return (
    <li>
      <PackCard
        {...packArt(item)}
        title={title}
        byline={author}
        caption={caption}
        dimmed={dimmed}
        action={
          onInstall && (
            <Hint label={t('common.actions.add')}>
              <button
                type="button"
                aria-label={addLabel}
                onClick={() => onInstall(item)}
                className="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-background/90 p-0 text-[18px] text-foreground transition-colors duration-150 hover:text-brand-ink focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PlusIcon />
              </button>
            </Hint>
          )
        }
        footer={
          actions && (
            <>
              <span className="me-auto flex">
                <Switch label={name} value={enabled} onChange={toggle} />
              </span>

              {actions}
            </>
          )
        }
      />

      {settings}
    </li>
  );
}
