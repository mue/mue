import { cn } from 'cn';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { formatBytes } from '@/features/background/media/image-metadata';

const link =
  'cursor-pointer border-0 bg-transparent p-0 text-[13px] [font-family:inherit] hover:underline';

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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
      <span className="font-medium text-foreground">
        {t('background.settings.source.image_count', { count })}
      </span>

      <span>
        {formatBytes(used)} / {formatBytes(quota)}
      </span>

      {percent > 80 && typeof navigator.storage?.persist === 'function' && (
        <Hint label={t('background.settings.source.persistent_storage.tooltip')}>
          <button type="button" onClick={onProtect} className={cn(link, 'text-brand-ink')}>
            {t('background.settings.source.protect_images')}
          </button>
        </Hint>
      )}

      {selected > 0 ? (
        <>
          <span className="font-medium">
            {t('background.settings.source.selected', {
              count: selected,
            })}
          </span>

          <button type="button" onClick={onDelete} className={cn(link, 'text-destructive')}>
            {t('background.settings.source.delete')}
          </button>

          <button
            type="button"
            onClick={selected < count ? onSelectAll : onDeselectAll}
            className={cn(link, 'text-muted-foreground hover:text-foreground')}
          >
            {selected < count
              ? t('background.settings.source.select_all')
              : t('background.settings.source.deselect_all')}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onSelectAll}
          className={cn(link, 'text-muted-foreground hover:text-foreground')}
        >
          {t('background.settings.source.select_all')}
        </button>
      )}
    </div>
  );
}
