import { useState, type ComponentType, type MouseEvent, type ReactNode } from 'react';
import { MdAdd, MdCheckCircle, MdClose, MdOutlineUploadFile, MdSettings } from 'react-icons/md';
import placeholderIcon from 'assets/icons/marketplace-placeholder.png';
import { cn } from 'cn';
import { Button as LegacyButton } from 'components/Elements';
import { Hint } from 'components/Hint';
import { useT } from 'contexts';
import { refreshAPIPackCache } from 'features/background/api/photoPackAPI';
import EventBus from 'utils/eventbus';
import { getProxiedImageUrl } from 'utils/marketplace';
import LegacyItemSettingsModal from '../Modals/ItemSettingsModal';
import { typeKeys, type MarketplaceItem } from '../../types';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: (event: MouseEvent) => void;
  icon: ReactNode;
  style?: object;
}>;

const ItemSettingsModal = LegacyItemSettingsModal as ComponentType<{
  pack: MarketplaceItem;
  isOpen: boolean;
  onClose: () => void;
  isEnabled: boolean;
}>;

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
  if (!name) return '??';
  const words = name.split(' ');
  if (words.length === 1) return name.substring(0, 2).toUpperCase();
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
};

const readEnabled = (): Record<string, boolean> =>
  JSON.parse(localStorage.getItem('enabledPacks') || '{}');

const chip =
  'rounded-[150px] border border-solid px-[15px] py-0.5 text-[12px] [font-weight:bolder] text-glass-muted';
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
  const [enabled, setEnabled] = useState(() => readEnabled()[packId] !== false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const name = item.display_name || item.name;
  const collection = item.in_collections?.[0];

  const toggle = async () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem('enabledPacks', JSON.stringify({ ...readEnabled(), [packId]: next }));
    onTogglePack?.(packId, next);

    if (item.type === 'quotes') {
      localStorage.removeItem('quoteQueue');
      localStorage.removeItem('currentQuote');
      EventBus.emit('refresh', 'quote');
    } else if (item.type === 'photos') {
      localStorage.removeItem('photoPackQueue');
      localStorage.removeItem('currentPhoto');
      if (next && item.api_enabled) await refreshAPIPackCache(packId);
      const background = document.getElementById('backgroundImage');
      if (!background?.style.backgroundImage) EventBus.emit('refresh', 'background');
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
        'group/item relative flex w-auto translate-z-0 cursor-pointer flex-col items-start gap-[15px] rounded-[12px] bg-modal-secondary bg-cover bg-center bg-no-repeat p-6 shadow-[0_0_0_1px_var(--modal-active)] transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] will-change-transform hover:-translate-y-[5px] group-data-[view=list]/items:flex-row group-data-[view=list]/items:items-center group-data-[view=list]/items:gap-5 group-data-[view=list]/items:px-6 group-data-[view=list]/items:py-4 group-data-[view=list]/items:hover:translate-x-[5px] group-data-[view=list]/items:hover:translate-y-0',
        sideloaded &&
          'cursor-default hover:translate-0 group-data-[view=list]/items:hover:translate-x-0',
        !enabled && isAdded && 'opacity-50',
      )}
      onClick={() => !sideloaded && !settingsOpen && toggleFunction(item)}
    >
      {isAdded && onTogglePack && (
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={name}
          onClick={stop(toggle)}
          className={cn(
            'absolute top-5 right-5 z-3 h-8 w-[52px] cursor-pointer rounded-2xl border-0 p-0 transition-[background-color] duration-200',
            enabled ? 'bg-[#ff5c25]' : 'bg-[rgba(128,128,128,0.3)]',
          )}
        >
          <span
            className={cn(
              'absolute top-1 size-6 rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.2)] transition-[left] duration-200',
              enabled ? 'left-6' : 'left-1',
            )}
          />
        </button>
      )}
      {sideloaded && (
        <Hint label={t('modals.main.addons.sideload.title')}>
          <div className={cn('absolute top-3 z-2 grid', isAdded ? 'right-12' : 'right-3')}>
            <div className="flex size-7 cursor-help items-center justify-center rounded-full bg-[rgb(100_100_100/90%)] text-[16px] text-white">
              <MdOutlineUploadFile />
            </div>
          </div>
        </Hint>
      )}
      {isInstalled && item.colour && !sideloaded && !isAdded && (
        <div className="pointer-events-none absolute top-3 right-3 z-2 flex size-8 items-center justify-center rounded-full border-2 border-solid border-white/40 text-[20px] text-white shadow-[0_2px_6px_rgb(0_0_0/30%)] will-change-transform group-hover/item:scale-105">
          <MdCheckCircle />
        </div>
      )}
      {!isInstalled && onInstall && !isAdded && (
        <button
          type="button"
          aria-label={name}
          onClick={stop(() => onInstall(item))}
          className="absolute top-5 right-5 z-2 flex size-9 cursor-pointer items-center justify-center rounded-full border border-solid border-white/18 bg-[linear-gradient(135deg,rgba(255,92,37,0.95)_0%,rgba(255,130,67,0.85)_100%)] p-0 text-white backdrop-blur-[10px] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:scale-115 hover:bg-[linear-gradient(135deg,rgba(255,92,37,1)_0%,rgba(255,130,67,0.95)_100%)]"
        >
          <MdAdd size={22} />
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
            'flex shrink-0 items-center justify-center text-[20px] font-semibold tracking-[1px] text-glass-foreground',
          )}
        >
          {initials(name)}
        </div>
      )}
      <div className="z-1 flex w-full flex-col items-start group-data-[view=list]/items:flex-1 group-data-[view=list]/items:flex-row group-data-[view=list]/items:items-center group-data-[view=list]/items:justify-between group-data-[view=list]/items:gap-[15px]">
        <span
          className={cn(
            'text-[18px] group-data-[view=list]/items:text-[16px]',
            !enabled && isAdded && 'text-glass-muted',
          )}
        >
          {name}
        </span>
        {!isCurator && (
          <span className="text-[14px] text-glass-muted group-data-[view=list]/items:text-[13px]">
            {t('modals.main.marketplace.by', { author: item.author })}
          </span>
        )}
        {showChips && (
          <div className="mt-5 flex flex-row flex-wrap gap-2 group-data-[view=list]/items:ms-auto group-data-[view=list]/items:mt-0">
            {item.type && (
              <span className={cn(chip, 'border-[rgb(209_213_219/30%)] bg-white/10')}>
                {t(`modals.main.marketplace.${typeKeys[item.type] || item.type}`)}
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
          <div className="mt-6 flex w-full gap-2">
            {hasSettings && (
              <Button
                type="settings"
                onClick={stop(() => setSettingsOpen(true))}
                icon={<MdSettings />}
                style={{ flex: 1 }}
              />
            )}
            <Button
              type="settings"
              onClick={stop(() => onUninstall(item.type, item.name))}
              icon={<MdClose />}
              style={{ flex: 1 }}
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
