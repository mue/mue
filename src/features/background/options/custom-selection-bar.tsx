import { cn } from 'cn';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { formatBytes } from '@/features/background/media/image-metadata';

const link =
  'ms-[5px] cursor-pointer border-0 bg-transparent p-0 underline transition-opacity duration-200 hover:opacity-80';

type Props = {
  count: number;
  selected: number;
  used: number;
  quota: number;
  onProtect: () => void;
  onDelete: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
};

export function CustomSelectionBar({
  count,
  selected,
  used,
  quota,
  onProtect,
  onDelete,
  onSelectAll,
  onDeselectAll,
}: Props) {
  const t = useT();
  const percent = (used / quota) * 100;

  return (
    <div className="flex items-center gap-2.5 text-[14px] text-glass-muted">
      <span className="flex font-medium text-glass-foreground">
        {t('background.settings.source.image_count', { count })}

        <span className="font-normal text-glass-muted">
          {' '}
          · {formatBytes(used)} / {formatBytes(quota)}
          {percent > 80 && typeof navigator.storage?.persist === 'function' && (
            <Hint label={t('background.settings.source.persistent_storage.tooltip')}>
              <div className="relative grid">
                <button
                  type="button"
                  onClick={onProtect}
                  className={cn(link, 'text-[13px] text-[#ff5c25]')}
                >
                  {t('background.settings.source.protect_images')}
                </button>
              </div>
            </Hint>
          )}
        </span>
      </span>

      {count > 0 && <span className="opacity-50">·</span>}

      {selected > 0 ? (
        <>
          <span className="font-medium">
            {t('background.settings.source.selected', {
              count: selected,
            })}
          </span>

          <button
            type="button"
            onClick={onDelete}
            className={cn(link, 'text-[14px] text-[rgb(255_71_87)]')}
          >
            {t('background.settings.source.delete')}
          </button>

          <button
            type="button"
            onClick={selected < count ? onSelectAll : onDeselectAll}
            className={cn(link, 'text-[14px] text-glass-muted hover:text-glass-foreground')}
          >
            {selected < count
              ? t('background.settings.source.select_all')
              : t('background.settings.source.deselect_all')}
          </button>
        </>
      ) : (
        count > 0 && (
          <button
            type="button"
            onClick={onSelectAll}
            className={cn(link, 'text-[14px] text-glass-muted hover:text-glass-foreground')}
          >
            {t('background.settings.source.select_all')}
          </button>
        )
      )}
    </div>
  );
}
