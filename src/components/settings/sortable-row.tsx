import { cn } from 'cn';
import { GripVerticalIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useSortableItem } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

const action =
  'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] border border-solid border-black/15 bg-black/5 px-4 py-2 in-data-compact:px-2 text-[14px] whitespace-nowrap text-black transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white [&_svg]:shrink-0 [&_svg]:text-[16px]';

export const sortableRows = 'm-0 flex w-full list-none flex-col gap-3 px-0 py-4';

type Props = {
  id: string;
  icon: ReactNode;
  title: string;
  url: string;
  detail?: string;
  disabled?: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

export function SortableRow({ id, icon, title, url, detail, disabled, onEdit, onRemove }: Props) {
  const t = useT();
  const { item, handle } = useSortableItem(id, disabled);

  return (
    <li
      {...item}
      {...handle}
      role={undefined}
      className={cn(
        'group flex cursor-grab items-center gap-4 in-data-compact:gap-2.5 in-data-compact:p-2.5 rounded-[12px] border border-solid border-black/8 bg-black/3 px-5 py-4 transition-all duration-[10ms] select-none hover:border-black/12 hover:bg-black/6 active:cursor-grabbing dark:border-white/8 dark:bg-white/3 dark:hover:border-white/12 dark:hover:bg-white/6',
        disabled && 'cursor-default',
      )}
    >
      <GripVerticalIcon
        aria-hidden
        className="shrink-0 text-[20px] text-black/40 opacity-30 transition-[opacity,color] duration-200 group-hover:text-black/70 group-hover:opacity-100 dark:text-white/40 dark:group-hover:text-white/70"
      />

      <div className="flex size-12 in-data-compact:size-9 in-data-compact:[&_img]:size-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-solid border-black/10 bg-black/8 dark:border-white/10 dark:bg-white/8 [&_img]:pointer-events-none [&_img]:size-8 [&_img]:object-contain [&_img]:select-none">
        {icon}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.3]">
        <div className="truncate text-[16px] font-semibold text-black dark:text-white">{title}</div>
        <div className="truncate text-[13px] text-black/50 dark:text-white/50">{url}</div>

        {detail && (
          <div className="text-[11px] text-black/40 italic dark:text-white/40">{detail}</div>
        )}
      </div>

      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={onEdit}
          disabled={disabled}
          className={cn(
            action,
            'enabled:hover:border-black/25 enabled:hover:bg-black/10 dark:enabled:hover:border-white/25 dark:enabled:hover:bg-white/10',
          )}
        >
          <PencilIcon />
          <span className="in-data-compact:sr-only">{t('common.actions.edit')}</span>
        </button>

        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className={cn(
            action,
            'enabled:hover:border-[rgb(239_68_68/40%)] enabled:hover:bg-[rgb(239_68_68/15%)] enabled:hover:text-[#ef4444]',
          )}
        >
          <Trash2Icon />
          <span className="in-data-compact:sr-only">{t('common.actions.remove')}</span>
        </button>
      </div>
    </li>
  );
}
