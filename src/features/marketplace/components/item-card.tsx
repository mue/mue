import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { FileUpIcon, PlusIcon, SettingsIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { card } from '@/components/classes';
import { Switch } from '@/components/settings/controls/switch';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { ItemSettingsModal } from '@/features/marketplace/components/item-settings-modal';
import { PackIcon } from '@/features/marketplace/components/pack-icon';
import {
  getLibrary,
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
  const hasSettings = !!onUninstall && type === 'photo_packs' && !!item.settings_schema?.length;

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

  const cover = {
    className: cn(
      'grid shrink-0 place-items-center transition-[opacity,filter] duration-200',
      item.colour
        ? 'bg-[linear-gradient(to_bottom,rgb(255_255_255/8%),rgb(0_0_0/12%))]'
        : 'bg-muted',
      dimmed && 'opacity-50 grayscale',
    ),
    style: item.colour ? { backgroundColor: item.colour } : undefined,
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
      className='block max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-start text-[15px] leading-snug font-semibold text-inherit outline-none transition-colors duration-150 [font-family:inherit] group-hover/card:text-brand-ink after:absolute after:inset-0 after:rounded-(--radius-panel) after:content-[""] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset'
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
        <div {...cover} className={cn(cover.className, 'size-12 rounded-(--radius-control)')}>
          <PackIcon item={item} className="size-8 rounded-[8px] text-[12px]" />
        </div>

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

  return (
    <li className={cn(card, 'flex flex-col')}>
      <div {...cover} className={cn(cover.className, 'aspect-[4/3]')}>
        <PackIcon
          item={item}
          className="size-18 rounded-[16px] text-[20px] shadow-[0_10px_28px_-10px_rgb(0_0_0/50%)] transition-transform duration-500 ease-out-expo group-hover/card:scale-105"
        />
      </div>

      {onInstall && (
        <Hint label={t('common.actions.add')}>
          <button
            type="button"
            aria-label={`${t('common.actions.add')}: ${name}`}
            onClick={() => onInstall(item)}
            className="absolute end-2.5 top-2.5 z-1 grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-background/90 p-0 text-[18px] text-foreground transition-colors duration-150 hover:text-brand-ink focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PlusIcon />
          </button>
        </Hint>
      )}

      <div className={cn('flex flex-1 flex-col p-4', dimmed && 'text-muted-foreground')}>
        {title}
        {author && (
          <p className="m-0 mt-0.5 truncate text-[13px] text-muted-foreground">{author}</p>
        )}
        <p className="m-0 mt-auto truncate pt-3 text-[12px] text-muted-foreground">{caption}</p>
      </div>

      {actions && (
        <div className="relative z-1 flex items-center gap-1 border-0 border-t border-solid border-border py-2 ps-4 pe-2">
          <span className="me-auto flex">
            <Switch label={name} value={enabled} onChange={toggle} />
          </span>

          {actions}
        </div>
      )}

      {settings}
    </li>
  );
}
