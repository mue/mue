import { Segmented } from '@mue/ui/segmented';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { zoomOf } from '@/utils/page/zoom-of';

import { positionOf } from '@/features/widgets/api/geometry/anchors';
import { moveToColumn, updateWidget } from '@/features/widgets/api/items/change';
import { COLUMNS, columnOf, inColumn, isSide } from '@/features/widgets/api/items/read';
import { useShownAsButton, useShownWidgets } from '@/features/widgets/api/items/use-items';
import { isPair, pairOf } from '@/features/widgets/api/pairs';
import { measureWidget, screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { leavePair } from '@/features/widgets/editor/moving/leave-pair';
import { settle } from '@/features/widgets/editor/moving/push';
import { NumberField } from '@/features/widgets/editor/panel/number-field';
import { PositionRows } from '@/features/widgets/editor/panel/position-rows';
import { MIN_HEIGHT, MIN_WIDTH } from '@/features/widgets/editor/size-limits';
import { WIDGETS } from '@/features/widgets/registry/registry';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import type { WidgetItem } from '@/features/widgets/settings';

export function LayoutSection({ item }: { item: WidgetItem }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const button = useShownAsButton(item);
  const { id, type, position, width, height } = item;

  const side = columnOf(item);
  const column = inColumn(shown, side);
  const index = column.findIndex((other) => other.id === id);
  const pair = pairOf(shown, id);
  const grouped = !position && !isSide(side);
  const groups =
    type === 'group'
      ? []
      : shown.filter((other) => other.type === 'group' && !isPair(shown, other));

  const free = () => {
    const rect = measureWidget(id);

    if (rect) {
      leavePair(id);
      updateWidget(id, { position: positionOf(rect, screenSize()) });
      settle(id);
    }
  };

  const currentWidth = () => {
    const rect = measureWidget(id);

    return rect ? Math.round(rect.width / zoomOf(widgetElement(id))) : MIN_WIDTH;
  };

  const move = (at: number, to: string) => {
    leavePair(id);
    moveToColumn(id, at, to);
    settle(id);
  };

  return (
    <Group>
      <div dir="ltr" className="flex p-2">
        <Segmented
          label={t('widgets.editor.position')}
          value={position || pair ? 'free' : isSide(side) ? side : 'group'}
          onChange={(mode) => (mode === 'free' ? free() : move(Infinity, mode))}
          options={[
            ...COLUMNS.map((value) => ({ value, label: t(`widgets.editor.anchors.${value}`) })),
            { value: 'free' as const, label: t('widgets.editor.free') },
          ]}
          className="w-full [&_label]:px-1.5"
        />
      </div>

      {groups.length > 0 && (
        <Row title={t('group.settings.title')}>
          <Dropdown
            key={grouped ? side : ''}
            label={t('group.settings.title')}
            value={grouped && !pair ? side : 'center'}
            onChange={(next) => move(Infinity, next)}
            items={[
              { value: 'center', text: t('group.settings.background.none') },
              ...groups.map((group) => ({ value: group.id, text: nameOf(group.id) })),
            ]}
          />
        </Row>
      )}

      {!position && !pair && column.length > 1 && (
        <Row title={t('widgets.editor.order')}>
          <Button
            type="icon"
            disabled={index <= 0}
            onClick={() => move(index - 1, side)}
            icon={<ArrowUpIcon />}
            tooltipTitle={t('widgets.editor.move_up')}
          />

          <Button
            type="icon"
            disabled={index === column.length - 1}
            onClick={() => move(index + 1, side)}
            icon={<ArrowDownIcon />}
            tooltipTitle={t('widgets.editor.move_down')}
          />
        </Row>
      )}

      <PositionRows id={id} position={position} />

      {WIDGETS[type].resizableWidth && !button && (
        <>
          <NumberField
            label={t('widgets.editor.width')}
            value={width}
            min={MIN_WIDTH}
            startFrom={currentWidth}
            placeholder={WIDGETS[type].size ? undefined : t('widgets.editor.automatic')}
            onChange={(next) => updateWidget(id, { width: next })}
          />

          {WIDGETS[type].resizableHeight && (
            <NumberField
              label={t('widgets.editor.height')}
              value={height}
              min={MIN_HEIGHT}
              onChange={(next) => updateWidget(id, { height: next })}
            />
          )}
        </>
      )}
    </Group>
  );
}
