import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { Trash2Icon, XIcon } from 'lucide-react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { formatBytes } from '@/utils/format/format-bytes';

const NEARLY_FULL = 0.8;

const sorts = [
  ['date_desc', 'date_newest'],
  ['date_asc', 'date_oldest'],
  ['name_asc', 'name_asc'],
  ['name_desc', 'name_desc'],
  ['size_asc', 'size_small'],
  ['size_desc', 'size_large'],
] as const;

const bar = 'flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2';
const summary = 'text-[13px] text-muted-foreground tabular-nums';

type ProgressProps = { current: number; total: number };

export function UploadProgress({ current, total }: ProgressProps) {
  const t = useT();
  const label = t('background.settings.source.uploading', { current, total });

  return (
    <div className={bar}>
      <span role="status" className={summary}>
        {label}
      </span>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={current}
        aria-valuemin={0}
        aria-valuemax={total}
        className="h-2 w-40 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-200 motion-reduce:transition-none"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

type SelectionProps = {
  count: number;
  selected: number;
  onRemove: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
};

export function SelectionToolbar({
  count,
  selected,
  onRemove,
  onSelectAll,
  onDeselectAll,
}: SelectionProps) {
  const t = useT();

  return (
    <div className={cn(bar, 'sticky -top-6 z-2 -mx-2 -my-3 bg-background px-2 py-3')}>
      <span role="status" className="text-[14px] font-medium text-foreground tabular-nums">
        {t('background.settings.source.selected', { count: selected })}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={onSelectAll}
          disabled={selected === count}
          label={t('background.settings.source.select_all')}
        />

        <Button onClick={onRemove} icon={<Trash2Icon />} label={t('common.actions.remove')} />

        <IconButton
          variant="ghost"
          label={t('background.settings.source.deselect_all')}
          onClick={onDeselectAll}
        >
          <XIcon />
        </IconButton>
      </div>
    </div>
  );
}

type Props = { count: number; used: number; quota: number };

export function Toolbar({ count, used, quota }: Props) {
  const t = useT();

  const nearlyFull = used / quota > NEARLY_FULL;
  const size = nearlyFull ? `${formatBytes(used)} / ${formatBytes(quota)}` : formatBytes(used);

  const protect = async () => {
    try {
      toast(
        t(
          `background.settings.source.persistent_storage.${(await navigator.storage.persist()) ? 'granted' : 'denied'}`,
        ),
      );
    } catch (error) {
      console.error('Storage request error:', error);
      toast(t('background.settings.source.persistent_storage.error'));
    }
  };

  return (
    <div className={bar}>
      <span className={summary}>
        {[t('background.settings.source.image_count', { count }), used > 0 && size]
          .filter(Boolean)
          .join(' · ')}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        {nearlyFull && typeof navigator.storage?.persist === 'function' && (
          <Hint label={t('background.settings.source.persistent_storage.tooltip')}>
            <span className="flex">
              <Button onClick={protect} label={t('background.settings.source.protect_images')} />
            </span>
          </Hint>
        )}

        <Dropdown
          label={t('marketplace.library.sort.title')}
          name="background.customSort"
          items={sorts.map(([value, key]) => ({
            value,
            text: t(`background.settings.source.sort.options.${key}`),
          }))}
        />
      </div>
    </div>
  );
}
