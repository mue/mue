import { cn } from 'cn';
import { ChevronDownIcon, LayoutTemplateIcon, RotateCcwIcon } from 'lucide-react';
import { useId, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';

import { panel } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import { placementStyle } from '@/features/widgets/api/geometry';
import { COLUMNS } from '@/features/widgets/api/items';
import {
  applyLayout,
  LAYOUT_NAMES,
  LAYOUTS,
  resetLayout,
  type LayoutName,
} from '@/features/widgets/api/layouts';
import { widgetUndo } from '@/features/widgets/editor/undo';
import type { Column } from '@/features/widgets/settings';

const SIDES: Record<Column, string> = {
  left: 'left-2 items-start',
  center: 'inset-x-0 items-center',
  right: 'right-2 items-end',
};

const SHAPES: Record<string, string> = {
  time: 'h-3.5 w-10 rounded-[3px] bg-foreground/70',
  search: 'h-2 w-9 rounded-full ring-1 ring-foreground/50 ring-inset',
  greeting: 'h-1.5 w-12 rounded-full bg-foreground/45',
  date: 'h-1.5 w-8 rounded-full bg-foreground/30',
  quote: 'h-1.5 w-14 rounded-full bg-foreground/30',
};

function LayoutSketch({ name }: { name: LayoutName }) {
  const places = Object.entries(LAYOUTS[name]);

  return (
    <span
      aria-hidden
      dir="ltr"
      className="relative block h-20 overflow-hidden rounded-[8px] bg-muted ring-1 ring-border"
    >
      {COLUMNS.map((side) => (
        <span
          key={side}
          className={cn('absolute inset-y-0 flex flex-col justify-center gap-1.5', SIDES[side])}
        >
          {places.map(
            ([type, place]) => place === side && <i key={type} className={SHAPES[type]} />,
          )}
        </span>
      ))}

      {places.map(
        ([type, place]) =>
          typeof place !== 'string' && (
            <i
              key={type}
              className={cn(
                SHAPES[type],
                'absolute translate-x-(--shift-x) translate-y-(--shift-y)',
              )}
              style={placementStyle({ ...place, x: place.x / 2, y: place.y / 2 }) as CSSProperties}
            />
          ),
      )}
    </span>
  );
}

export function LayoutIdeas() {
  const t = useT();
  const id = useId();

  const [open, setOpen] = useState(false);

  const change = (message: string, action: () => () => void) => {
    const undo = widgetUndo.run(action);

    toast(message, { action: { label: t('widgets.editor.undo'), onClick: undo } });
  };

  const title = t('widgets.settings.layouts.title');

  return (
    <section className={panel}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-15 w-full cursor-pointer items-center gap-4 rounded-[12px] border-0 bg-transparent px-4 py-2.5 text-start text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <LayoutTemplateIcon className="w-5 shrink-0 text-[18px] text-muted-foreground" />
        <span className="flex-1 text-[14px] font-medium">{title}</span>

        <ChevronDownIcon
          className={cn(
            'shrink-0 text-[18px] text-muted-foreground transition-transform duration-200 motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>

      <div id={id} hidden={!open} className="p-2 pt-0">
        <div className="flex items-center justify-between gap-4 px-2 pb-2">
          <p className="m-0 text-[13px]! text-pretty text-muted-foreground">
            {t('widgets.settings.layouts.description')}
          </p>

          <Button
            onClick={() => change(t('widgets.settings.layouts.was_reset'), resetLayout)}
            icon={<RotateCcwIcon />}
            label={t('widgets.settings.layouts.reset')}
          />
        </div>

        <div className="grid grid-cols-5 gap-1 max-md:grid-cols-2">
          {LAYOUT_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                change(t('widgets.settings.layouts.applied'), () => applyLayout(name));
              }}
              className="flex cursor-pointer flex-col gap-2 rounded-[10px] border-0 bg-transparent p-2 text-center text-[13px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LayoutSketch name={name} />
              {t(`widgets.settings.layouts.options.${name}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
