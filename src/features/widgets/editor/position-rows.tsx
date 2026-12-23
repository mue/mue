import { cn } from 'cn';

import { Row, SwitchRow } from '@/components/settings/row';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { ANCHOR_NAMES, pinTo } from '@/features/widgets/api/geometry';
import { placeAll } from '@/features/widgets/api/items';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import { measureWidget, screenSize } from '@/features/widgets/editor/measure';
import { NumberField } from '@/features/widgets/editor/number-field';
import { measureBodies, settle } from '@/features/widgets/editor/push';
import type { Anchor, Position } from '@/features/widgets/settings';

export function PositionRows({ id, position }: { id: string; position: Position | null }) {
  const t = useT();

  const pin = (anchor: Anchor) => {
    const rect = measureWidget(id);

    if (rect) {
      const obstacles = measureBodies().filter((body) => body.id !== id);

      placeAll({
        [id]: pinTo(
          anchor,
          rect,
          screenSize(),
          obstacles.map((body) => body.rect),
        ),
      });

      settle(id);
    }
  };

  return (
    <>
      <Row
        title={t('widgets.editor.anchor')}
        description={position && t(`widgets.editor.anchors.${ANCHOR_KEYS[position.anchor]}`)}
      >
        <div className="grid grid-cols-3 gap-[3px] rounded-[10px] bg-muted p-1">
          {ANCHOR_NAMES.map((anchor) => {
            const active = anchor === position?.anchor;
            const label = t(`widgets.editor.anchors.${ANCHOR_KEYS[anchor]}`);

            return (
              <Hint key={anchor} label={label} side="top">
                <button
                  type="button"
                  aria-label={label}
                  aria-pressed={active}
                  onClick={() => pin(anchor)}
                  className={cn(
                    'grid size-5 cursor-pointer place-items-center rounded-[6px] border-0 p-0 transition-colors duration-150 before:size-[5px] before:rounded-full before:content-[""] focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-brand before:bg-primary-foreground'
                      : 'bg-transparent before:bg-muted-foreground hover:bg-background',
                  )}
                />
              </Hint>
            );
          })}
        </div>
      </Row>

      {position && (
        <>
          <div className="flex gap-2 px-3 py-2">
            <NumberField
              label={t('widgets.editor.offset_x')}
              value={position.x}
              onChange={(x) => placeAll({ [id]: { ...position, x: x ?? 0 } })}
            />

            <NumberField
              label={t('widgets.editor.offset_y')}
              value={position.y}
              onChange={(y) => placeAll({ [id]: { ...position, y: y ?? 0 } })}
            />
          </div>

          <SwitchRow
            name="widgets.push"
            title={t('widgets.editor.push')}
            onChange={() => settle(id)}
          />
        </>
      )}
    </>
  );
}
