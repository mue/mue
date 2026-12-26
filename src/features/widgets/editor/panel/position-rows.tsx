import { glideStyles, Trail, useGlide } from '@mue/ui/motion';
import { Tooltip } from '@mue/ui/tooltip';
import { cn } from 'cn';

import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { ANCHOR_NAMES, pinTo } from '@/features/widgets/api/geometry/anchors';
import { placeAll } from '@/features/widgets/api/items/change';
import { measureWidget, screenSize } from '@/features/widgets/editor/measure';
import { leavePair } from '@/features/widgets/editor/moving/leave-pair';
import { measureBodies, settle } from '@/features/widgets/editor/moving/push';
import { ANCHOR_KEYS } from '@/features/widgets/editor/panel/anchor-keys';
import { NumberField } from '@/features/widgets/editor/panel/number-field';
import type { Anchor, Position } from '@/features/widgets/settings';

export function PositionRows({ id, position }: { id: string; position: Position | null }) {
  const t = useT();
  const glide = useGlide();

  const pin = (anchor: Anchor) => {
    const rect = measureWidget(id);

    if (rect) {
      const obstacles = measureBodies(id).filter((body) => body.id !== id);

      leavePair(id);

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
        <div
          dir="ltr"
          className="relative isolate grid grid-cols-3 gap-[3px] rounded-[10px] bg-muted p-1"
        >
          <Trail item="button" className="rounded-[6px] bg-background ring-1 ring-border" />

          {ANCHOR_NAMES.map((anchor) => {
            const active = anchor === position?.anchor;
            const label = t(`widgets.editor.anchors.${ANCHOR_KEYS[anchor]}`);

            return (
              <Tooltip key={anchor} label={label}>
                <button
                  type="button"
                  aria-label={label}
                  aria-pressed={active}
                  onClick={() => pin(anchor)}
                  className={cn(
                    'relative grid size-6 cursor-pointer place-items-center rounded-[6px] border-0 bg-transparent p-0 before:size-[5px] before:rounded-full before:transition-[background-color,scale] before:duration-200 before:content-[""] hover:before:scale-140 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:before:transition-none',
                    active ? 'before:bg-primary-foreground' : 'before:bg-muted-foreground',
                  )}
                >
                  {active && (
                    <span
                      ref={glide}
                      data-glide
                      aria-hidden
                      className={cn(glideStyles, 'inset-0 -z-1 rounded-[6px] bg-brand')}
                    />
                  )}
                </button>
              </Tooltip>
            );
          })}
        </div>
      </Row>

      {position && (
        <>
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
