import { ChevronRightIcon, GripVerticalIcon, Trash2Icon } from 'lucide-react';
import { createElement } from 'react';

import { Button } from '@/components/ui/button';
import { useSortableItem } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

import type { WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES } from '@/features/widgets/widget-types';

type Props = {
  item: WidgetItem;
  name: string;
  placement?: string;
  sortable: boolean;
  onOpen: () => void;
  onRemove: () => void;
  onHighlight: (id: string | null) => void;
};

export function WidgetRow({
  item,
  name,
  placement,
  sortable,
  onOpen,
  onRemove,
  onHighlight,
}: Props) {
  const t = useT();
  const { item: row, handle } = useSortableItem(item.id, !sortable);

  return (
    <li
      {...row}
      onPointerEnter={() => onHighlight(item.id)}
      onPointerLeave={() => onHighlight(null)}
      className="relative flex min-h-13 items-center gap-3 bg-card px-4 py-2 first:rounded-t-[12px] last:rounded-b-[12px] hover:bg-secondary"
    >
      {sortable && (
        <button
          {...handle}
          type="button"
          aria-label={t('widgets.settings.reorder', { name })}
          className="relative z-1 -ms-2 grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-[6px] border-0 bg-transparent p-0 text-[16px] text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        >
          <GripVerticalIcon />
        </button>
      )}

      {createElement(WIDGET_TYPES[item.type].icon, {
        className: 'shrink-0 text-[18px] text-muted-foreground',
      })}

      <button
        type="button"
        onClick={onOpen}
        className="min-w-0 flex-1 cursor-pointer truncate border-0 bg-transparent p-0 text-start text-[14px] font-medium text-foreground after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring"
      >
        {name}
      </button>

      {placement && <span className="shrink-0 text-[13px] text-muted-foreground">{placement}</span>}

      <div className="relative z-1 flex shrink-0">
        <Button
          type="icon"
          onClick={onRemove}
          icon={<Trash2Icon />}
          tooltipTitle={t('common.actions.remove')}
        />
      </div>

      <ChevronRightIcon className="shrink-0 text-[18px] text-muted-foreground rtl:rotate-180" />
    </li>
  );
}
