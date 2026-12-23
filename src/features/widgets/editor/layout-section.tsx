import { Segmented } from '@mue/ui/segmented';
import { cn } from 'cn';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import { ANCHOR_NAMES, pinTo, positionOf } from '@/features/widgets/api/geometry';
import {
  COLUMNS,
  columnOf,
  inColumn,
  moveToColumn,
  updateWidget,
  useShownWidgets,
} from '@/features/widgets/api/items';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import { measureObstacles, measureWidget, screenSize } from '@/features/widgets/editor/measure';
import { NumberField } from '@/features/widgets/editor/number-field';
import { MIN_HEIGHT, MIN_WIDTH } from '@/features/widgets/editor/size-limits';
import type { Anchor, WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES } from '@/features/widgets/widget-types';

export function LayoutSection({ item }: { item: WidgetItem }) {
  const t = useT();
  const shown = useShownWidgets();
  const { id, type, position, width, height } = item;

  const side = columnOf(item);
  const column = inColumn(shown, side);
  const index = column.findIndex((other) => other.id === id);

  const free = () => {
    const rect = measureWidget(id);

    if (rect) {
      updateWidget(id, { position: positionOf(rect, screenSize()) });
    }
  };

  const pin = (anchor: Anchor) => {
    const rect = measureWidget(id);

    if (rect) {
      const obstacles = measureObstacles(shown.filter((other) => other.id !== id));

      updateWidget(id, { position: pinTo(anchor, rect, screenSize(), obstacles) });
    }
  };

  return (
    <Group>
      <div className="flex p-2">
        <Segmented
          label={t('widgets.editor.position')}
          value={position ? 'free' : side}
          onChange={(mode) => (mode === 'free' ? free() : moveToColumn(id, Infinity, mode))}
          options={[
            ...COLUMNS.map((value) => ({ value, label: t(`widgets.editor.anchors.${value}`) })),
            { value: 'free' as const, label: t('widgets.editor.free') },
          ]}
          className="w-full [&_label]:px-1.5"
        />
      </div>

      {!position && column.length > 1 && (
        <Row title={t('widgets.editor.order')}>
          <Button
            type="icon"
            disabled={index <= 0}
            onClick={() => moveToColumn(id, index - 1, side)}
            icon={<ArrowUpIcon />}
            tooltipTitle={t('widgets.editor.move_up')}
          />

          <Button
            type="icon"
            disabled={index === column.length - 1}
            onClick={() => moveToColumn(id, index + 1, side)}
            icon={<ArrowDownIcon />}
            tooltipTitle={t('widgets.editor.move_down')}
          />
        </Row>
      )}

      <Row
        title={t('widgets.editor.anchor')}
        description={position && t(`widgets.editor.anchors.${ANCHOR_KEYS[position.anchor]}`)}
      >
        <div className="grid grid-cols-3 gap-[3px] rounded-[10px] bg-muted p-1">
          {ANCHOR_NAMES.map((anchor) => {
            const active = anchor === position?.anchor;
            const label = t(`widgets.editor.anchors.${ANCHOR_KEYS[anchor]}`);

            return (
              <button
                key={anchor}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={active}
                onClick={() => pin(anchor)}
                className={cn(
                  'grid size-5 cursor-pointer place-items-center rounded-[6px] border-0 p-0 transition-colors duration-150 before:size-[5px] before:rounded-full before:content-[""] focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-brand before:bg-primary-foreground'
                    : 'bg-transparent before:bg-muted-foreground hover:bg-background',
                )}
              />
            );
          })}
        </div>
      </Row>

      {position && (
        <div className="flex gap-2 px-3 py-2">
          <NumberField
            label={t('widgets.editor.offset_x')}
            value={position.x}
            onChange={(x) => updateWidget(id, { position: { ...position, x: x ?? 0 } })}
          />

          <NumberField
            label={t('widgets.editor.offset_y')}
            value={position.y}
            onChange={(y) => updateWidget(id, { position: { ...position, y: y ?? 0 } })}
          />
        </div>
      )}

      {WIDGET_TYPES[type].resizableWidth && (
        <div className="flex gap-2 px-3 py-2">
          <NumberField
            label={t('widgets.editor.width')}
            value={width}
            min={MIN_WIDTH}
            placeholder={type === 'embed' ? undefined : t('widgets.editor.automatic')}
            onChange={(next) => updateWidget(id, { width: next })}
          />

          {type === 'embed' && (
            <NumberField
              label={t('widgets.editor.height')}
              value={height}
              min={MIN_HEIGHT}
              onChange={(next) => updateWidget(id, { height: next })}
            />
          )}
        </div>
      )}
    </Group>
  );
}
