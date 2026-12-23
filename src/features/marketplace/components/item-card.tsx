import { cn } from 'cn';
import { CircleCheckIcon, FileUpIcon, PlusIcon, SettingsIcon, Trash2Icon } from 'lucide-react';
import { useState, type MouseEvent } from 'react';

import placeholderIcon from '@/assets/icons/marketplace-placeholder.png';
import { Switch } from '@/components/settings/controls/switch';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { ItemSettingsModal } from '@/features/marketplace/components/item-settings-modal';
import { getLibrary, updateLibrary, useLibrary } from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';

export type CardProps = {
  item: MarketplaceItem;
  toggleFunction: (item: MarketplaceItem) => void;
  onCollection?: boolean;
  isCurator?: boolean;
  isInstalled: boolean;
  isAdded: boolean;
  onUninstall?: (type: string, name: string) => void;
  onTogglePack?: (id: string, enabled: boolean) => void;
  onInstall?: (item: MarketplaceItem) => void;
  showChips: boolean;
};

const initials = (name?: string) => {
  if (!name) {
    return '??';
  }

  const words = name.split(' ');

  if (words.length === 1) {
    return name.substring(0, 2).toUpperCase();
  }

  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
};

const chip =
  'rounded-[150px] border border-solid px-[15px] py-0.5 text-[12px] [font-weight:bolder] text-muted-foreground';

const icon =
  'size-[60px]! rounded-[12px] bg-modal-active object-cover! transition-all duration-500';

export function ItemCard({
  item,
  toggleFunction,
  onCollection,
  isCurator,
  isInstalled,
  isAdded,
  onUninstall,
  onTogglePack,
  onInstall,
  showChips,
}: CardProps) {
  const t = useT();

  const sideloaded = item.sideload === true;
  const packId = item.id || item.name;
  const photoPack = item.type === 'photos' || item.type === 'photo_packs';
  const hasSettings = photoPack && !!item.settings_schema?.length;

  const enabled = useLibrary((library) => library.enabled[packId] !== false);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const name = item.display_name || item.name;
  const collection = item.in_collections?.[0];

  const toggle = async (next: boolean) => {
    updateLibrary({ enabled: { ...getLibrary().enabled, [packId]: next } });
    onTogglePack?.(packId, next);

    if (next && item.type === 'photos' && item.api_enabled) {
      await refreshAPIPackCache(packId);
    }
  };

  const stop =
    (action: () => void) =>
    (event: MouseEvent): void => {
      event.stopPropagation();
      action();
    };

  return (
    <div
      className={cn(
        'group/item relative flex cursor-pointer flex-col items-start gap-3 rounded-[12px] bg-card bg-cover bg-center bg-no-repeat p-4 text-foreground ring-1 ring-border transition-colors duration-150 hover:bg-secondary group-data-[view=list]/items:flex-row group-data-[view=list]/items:items-center group-data-[view=list]/items:gap-4 group-data-[view=list]/items:py-3',
        sideloaded && 'cursor-default',
        !enabled && isAdded && 'opacity-50',
      )}
      onClick={() => !sideloaded && !settingsOpen && toggleFunction(item)}
    >
      {isAdded && onTogglePack && (
        <div
          className="absolute top-4 right-4 z-3 group-data-[view=list]/items:top-1/2 group-data-[view=list]/items:-translate-y-1/2"
          onClick={(event) => event.stopPropagation()}
        >
          <Switch label={name} value={enabled} onChange={toggle} />
        </div>
      )}

      {sideloaded && (
        <Hint label={t('marketplace.library.sideload.title')}>
          <div className={cn('absolute top-3 z-2 grid', isAdded ? 'right-16' : 'right-3')}>
            <div className="flex size-7 cursor-help items-center justify-center rounded-full bg-[rgb(100_100_100/90%)] text-[16px] text-white">
              <FileUpIcon />
            </div>
          </div>
        </Hint>
      )}

      {isInstalled && item.colour && !sideloaded && !isAdded && (
        <div className="pointer-events-none absolute top-3 right-3 z-2 flex size-8 items-center justify-center rounded-full border-2 border-solid border-white/40 text-[20px] text-white shadow-[0_2px_6px_rgb(0_0_0/30%)] will-change-transform group-hover/item:scale-105">
          <CircleCheckIcon />
        </div>
      )}

      {!isInstalled && onInstall && !isAdded && (
        <button
          type="button"
          aria-label={name}
          onClick={stop(() => onInstall(item))}
          className="absolute top-5 right-5 z-2 flex size-9 cursor-pointer items-center justify-center rounded-full border border-solid border-white/18 bg-[linear-gradient(135deg,rgba(255,92,37,0.95)_0%,rgba(255,130,67,0.85)_100%)] p-0 text-white backdrop-blur-[10px] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:scale-115 hover:bg-[linear-gradient(135deg,rgba(255,92,37,1)_0%,rgba(255,130,67,0.95)_100%)]"
        >
          <PlusIcon size={22} />
        </button>
      )}

      {item.icon_url ? (
        <img
          className={cn(icon, 'shrink-0')}
          alt={t('common.alt_text.logo')}
          draggable={false}
          src={getProxiedImageUrl(item.icon_url)}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = placeholderIcon;
          }}
        />
      ) : (
        <div
          className={cn(
            icon,
            'flex shrink-0 items-center justify-center text-[20px] font-semibold tracking-[1px] text-foreground',
          )}
        >
          {initials(name)}
        </div>
      )}

      <div className="z-1 flex w-full flex-col items-start group-data-[view=list]/items:flex-1 group-data-[view=list]/items:flex-row group-data-[view=list]/items:items-center group-data-[view=list]/items:justify-between group-data-[view=list]/items:gap-[15px]">
        <span
          className={cn('text-[15px] font-medium', !enabled && isAdded && 'text-muted-foreground')}
        >
          {name}
        </span>

        {!isCurator && (
          <span className="text-[13px] text-muted-foreground">
            {t('marketplace.by', { author: item.author ?? '' })}
          </span>
        )}

        {showChips && (
          <div className="mt-5 flex flex-row flex-wrap gap-2 group-data-[view=list]/items:ms-auto group-data-[view=list]/items:mt-0">
            {item.type && (
              <span className={cn(chip, 'border-[rgb(209_213_219/30%)] bg-white/10')}>
                {typeKeys[item.type]
                  ? t(`marketplace.categories.${typeKeys[item.type]!}`)
                  : item.type}
              </span>
            )}

            {collection && !onCollection && !isAdded && (
              <span className={cn(chip, 'border-[rgb(209_213_219/40%)] bg-white/15')}>
                {collection.display_name || collection.name}
              </span>
            )}
          </div>
        )}

        {isAdded && onUninstall && (
          <div className="mt-4 flex w-full justify-end gap-2 group-data-[view=list]/items:mt-0 group-data-[view=list]/items:w-auto group-data-[view=list]/items:pe-14">
            {hasSettings && (
              <Button
                type="icon"
                onClick={stop(() => setSettingsOpen(true))}
                icon={<SettingsIcon />}
                tooltipTitle={t('app.tabs.settings')}
              />
            )}

            <Button
              type="icon"
              onClick={stop(() => onUninstall(item.type, item.name))}
              icon={<Trash2Icon />}
              tooltipTitle={t('common.actions.remove')}
            />
          </div>
        )}
      </div>

      {isAdded && hasSettings && (
        <ItemSettingsModal
          pack={item}
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          isEnabled={enabled}
        />
      )}
    </div>
  );
}
