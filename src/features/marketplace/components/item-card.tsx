import { IconButton } from '@mue/ui/button';
import { Menu } from '@mue/ui/menu';
import { packActionStyles, PackCard, packTitleStyles } from '@mue/ui/pack-card';
import { cn } from 'cn';
import { EllipsisIcon, FileUpIcon, PlusIcon, SettingsIcon, Trash2Icon } from 'lucide-react';

import { Switch } from '@/components/settings/controls/switch';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { WidgetControl } from '@/features/custom/components/widget-control';
import { setPackEnabled } from '@/features/marketplace/api/pack-enabled';
import { packArt, PackTile } from '@/features/marketplace/components/pack-icon';
import {
  isFromOutside,
  hasPackSettings,
  isPackEnabled,
  packName,
  useLibrary,
} from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';
import { SetupControl } from '@/features/setups/components/setup-control';

export type CardProps = {
  item: MarketplaceItem;
  view?: 'grid' | 'list';
  onOpen: (item: MarketplaceItem) => void;
  onInstall?: (item: MarketplaceItem) => void;
  onUninstall?: (item: MarketplaceItem) => void;
  onSettings?: (item: MarketplaceItem) => void;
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
  onSettings,
  onTogglePack,
}: CardProps) {
  const t = useT();
  const enabled = useLibrary((library) => isPackEnabled(item, library));

  const name = packName(item);
  const type = typeKeys[item.type];

  const list = view === 'list';
  const dimmed = !!onUninstall && !enabled;
  const hasSettings = !!onSettings && hasPackSettings(item);

  const author = item.author && t('marketplace.by', { author: item.author });
  const caption = describeContents(t, item) ?? (type && t(`marketplace.types.${type}`));

  const toggle = (next: boolean) => {
    void setPackEnabled(item, next);
    onTogglePack?.(next);
  };

  const control =
    type === 'preset_settings' ? (
      <SetupControl pack={item} />
    ) : type === 'widgets' ? (
      <WidgetControl pack={item} />
    ) : (
      <Switch label={name} value={enabled} onChange={toggle} />
    );

  const title = item.sideload ? (
    <span className="flex min-w-0 items-center gap-1.5 text-[15px] leading-snug font-semibold">
      <span className="truncate">{name}</span>

      {isFromOutside(item) && (
        <Hint label={t('marketplace.library.sideload.added')}>
          <span className="relative z-1 grid shrink-0 text-[14px] text-muted-foreground">
            <FileUpIcon aria-hidden />
            <span className="sr-only">{t('marketplace.library.sideload.added')}</span>
          </span>
        </Hint>
      )}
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
        <IconButton
          variant="ghost"
          size="sm"
          label={t('app.tabs.settings')}
          onClick={() => onSettings(item)}
        >
          <SettingsIcon />
        </IconButton>
      )}

      <IconButton
        variant="ghost"
        size="sm"
        label={t('common.actions.remove')}
        onClick={() => onUninstall(item)}
      >
        <Trash2Icon />
      </IconButton>
    </>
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

            <span className="ms-2 flex">{control}</span>
          </div>
        )}
      </li>
    );
  }

  const contents = [type && t(`marketplace.types.${type}`), describeContents(t, item)]
    .filter(Boolean)
    .join(' · ');

  const addLabel = `${t('common.actions.add')}: ${name}`;

  return (
    <li>
      <PackCard
        {...packArt(item)}
        title={title}
        byline={author}
        caption={onUninstall ? undefined : contents}
        dimmed={dimmed}
        footer={
          onUninstall && (
            <div className="flex min-h-9 w-full items-center justify-between gap-2 pe-2">
              <span className="min-w-0 truncate text-(length:--text-caption) text-muted-foreground tabular-nums">
                {describeContents(t, item)}
              </span>

              {control}
            </div>
          )
        }
        action={
          onInstall ? (
            <Hint label={t('common.actions.add')}>
              <button
                type="button"
                aria-label={addLabel}
                onClick={() => onInstall(item)}
                className={packActionStyles}
              >
                <PlusIcon />
              </button>
            </Hint>
          ) : (
            onUninstall && (
              <Menu
                trigger={
                  <IconButton
                    variant="ghost"
                    label={`${t('marketplace.library.more')}: ${name}`}
                    className={packActionStyles}
                  >
                    <EllipsisIcon />
                  </IconButton>
                }
                items={[
                  ...(hasSettings
                    ? [
                        {
                          label: t('app.tabs.settings'),
                          icon: <SettingsIcon />,
                          onSelect: () => onSettings(item),
                        },
                      ]
                    : []),
                  {
                    label: t('common.actions.remove'),
                    icon: <Trash2Icon />,
                    destructive: true,
                    onSelect: () => onUninstall(item),
                  },
                ]}
              />
            )
          )
        }
      />
    </li>
  );
}
