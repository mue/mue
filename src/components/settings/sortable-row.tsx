import { cn } from 'cn';
import { GripVerticalIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { useSortableItem } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

type Props = {
  id: string;
  icon: ReactNode;
  title: string;
  url: string;
  disabled?: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

export function SortableRow({ id, icon, title, url, disabled, onEdit, onRemove }: Props) {
  const t = useT();
  const { item, handle } = useSortableItem(id, disabled);
  const { role: _role, ...grip } = handle;

  return (
    <li
      {...item}
      {...grip}
      className={cn(
        'group flex min-h-15 in-data-compact:min-h-12 in-data-compact:gap-2 touch-manipulation items-center gap-3 bg-card px-3 py-2 select-none first:rounded-t-[12px] last:rounded-b-[12px] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-grab active:cursor-grabbing',
      )}
    >
      <GripVerticalIcon
        aria-hidden
        className="shrink-0 text-[16px] text-muted-foreground opacity-60 group-hover:opacity-100"
      />

      <div className="grid size-7 shrink-0 place-items-center text-[18px] text-muted-foreground [&_img]:pointer-events-none [&_img]:size-6 [&_img]:object-contain">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-medium text-foreground">{title}</div>
        <div className="truncate text-[13px] text-muted-foreground in-data-compact:hidden">
          {url}
        </div>
      </div>

      <div className="flex shrink-0 gap-2 in-data-compact:gap-1">
        <Button
          type="icon"
          onClick={onEdit}
          disabled={disabled}
          icon={<PencilIcon />}
          tooltipTitle={t('common.actions.edit')}
        />

        <Button
          type="icon"
          onClick={onRemove}
          disabled={disabled}
          icon={<Trash2Icon />}
          tooltipTitle={t('common.actions.remove')}
        />
      </div>
    </li>
  );
}
