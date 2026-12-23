import { BlocksIcon } from 'lucide-react';

import { SortableRow, sortableRows } from '@/components/settings/sortable-row';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

import { POSITION_KEYS } from '@/features/widgets/add-widget-modal';

export type CustomWidget = {
  key: string;
  id?: string;
  name: string;
  url: string;
  position?: string;
  renderAbove?: boolean;
};

type Props = {
  widgets: CustomWidget[];
  onChange: (widgets: CustomWidget[]) => void;
  onEdit: (widget: CustomWidget) => void;
  onRemove: (key: string) => void;
};

export function CustomWidgetList({ widgets, onChange, onEdit, onRemove }: Props) {
  const t = useT();

  return (
    <Sortable items={widgets} getId={(widget) => widget.key} onChange={onChange}>
      <ul className={sortableRows}>
        {widgets.map((widget) => {
          const position = t(
            `widgets.settings.position.options.${POSITION_KEYS[widget.position as keyof typeof POSITION_KEYS] ?? 'top_right'}`,
          );

          return (
            <SortableRow
              key={widget.key}
              id={widget.key}
              icon={<BlocksIcon className="text-[28px] text-black/70 dark:text-white/70" />}
              title={widget.id ? `${widget.name} (#${widget.id})` : widget.name}
              url={widget.url}
              detail={
                widget.renderAbove
                  ? `${position} • ${t('widgets.settings.above_widgets')}`
                  : position
              }
              onEdit={() => onEdit(widget)}
              onRemove={() => onRemove(widget.key)}
            />
          );
        })}
      </ul>
    </Sortable>
  );
}
