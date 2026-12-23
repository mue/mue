import { cn } from 'cn';

import { fieldLabel } from '@/components/settings/controls/control';
import { useT } from '@/lib/i18n';

import { ANCHOR_NAMES, positionOf } from '@/features/widgets/api/geometry';
import { moveToColumn, updateWidget } from '@/features/widgets/api/items';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import { measureWidget, screenSize } from '@/features/widgets/editor/measure';
import { NumberField } from '@/features/widgets/editor/number-field';
import { MIN_HEIGHT, MIN_WIDTH } from '@/features/widgets/editor/size-limits';
import type { Anchor, WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES } from '@/features/widgets/widget-types';

export function LayoutSection({ item }: { item: WidgetItem }) {
  const t = useT();
  const { id, type, position, width, height } = item;

  const pin = (anchor?: Anchor) => {
    const rect = measureWidget(id);

    if (rect) {
      updateWidget(id, { position: positionOf(rect, screenSize(), anchor) });
    }
  };

  const modes = [
    {
      label: t('widgets.editor.column'),
      active: !position,
      choose: () => moveToColumn(id, Infinity),
    },
    { label: t('widgets.editor.free'), active: Boolean(position), choose: () => pin() },
  ];

  return (
    <section className="flex flex-col gap-4 border-0 border-b border-solid border-sidebar-border pb-5">
      <div
        role="group"
        aria-label={t('widgets.editor.position')}
        className="flex gap-1 rounded-[12px] bg-modal p-1 shadow-[0_0_0_1px_var(--modal-active)]"
      >
        {modes.map(({ label, active, choose }) => (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => !active && choose()}
            className={cn(
              'h-9 flex-1 cursor-pointer rounded-[9px] border-0 text-[14px] font-medium text-glass-foreground transition-colors duration-200 [font-family:inherit] focus-visible:ring-2 focus-visible:ring-brand',
              active ? 'bg-modal-active' : 'bg-transparent hover:bg-modal-active/50',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {position && (
        <div className="flex items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <span className={fieldLabel}>{t('widgets.editor.anchor')}</span>

            <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-modal p-1.5 shadow-[0_0_0_1px_var(--modal-active)]">
              {ANCHOR_NAMES.map((anchor) => (
                <button
                  key={anchor}
                  type="button"
                  aria-label={t(`widgets.editor.anchors.${ANCHOR_KEYS[anchor]}`)}
                  title={t(`widgets.editor.anchors.${ANCHOR_KEYS[anchor]}`)}
                  aria-pressed={anchor === position.anchor}
                  onClick={() => pin(anchor)}
                  className={cn(
                    'size-6 cursor-pointer rounded-[6px] border-0 p-0 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand',
                    anchor === position.anchor
                      ? 'bg-brand'
                      : 'bg-modal-active hover:bg-glass-button-hover',
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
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
        </div>
      )}

      {WIDGET_TYPES[type].resizableWidth && (
        <div className="flex gap-4">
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
    </section>
  );
}
