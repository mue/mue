import { SETUP_VERSION, type Place, type Setup } from '@mue/widget-kit/setup';
import { SetupSketch } from '@mue/widget-kit/sketch-view';
import { RotateCcwIcon } from 'lucide-react';

import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { undoToast } from '@/lib/undo-toast';

import {
  applyLayout,
  LAYOUT_NAMES,
  LAYOUTS,
  resetLayout,
  type LayoutName,
} from '@/features/widgets/api/layouts';
import { widgetUndo } from '@/features/widgets/editor/undo';
import type { Column, Position } from '@/features/widgets/settings';

const placeOf = (place: Column | Position): Place => {
  return typeof place === 'string' ? place : [place.anchor, place.x, place.y];
};

const setupFor = (name: LayoutName): Setup => ({
  v: SETUP_VERSION,
  widgets: Object.entries(LAYOUTS[name])
    .filter(([type]) => type !== 'quoteInfo')
    .map(([type, place]) => ({ type, place: placeOf(place) })),
});

export function LayoutSketch({ name }: { name: LayoutName }) {
  return (
    <span
      aria-hidden
      className="block overflow-hidden rounded-[8px] ring-1 ring-border [--card:color-mix(in_oklab,var(--foreground)_40%,transparent)]"
    >
      <SetupSketch setup={setupFor(name)} label="" style={{ borderRadius: 0 }} />
    </span>
  );
}

export function LayoutIdeas() {
  const t = useT();

  const change = (message: string, action: () => () => void) => {
    const undo = widgetUndo.run(action);

    undoToast(message, undo);
  };

  return (
    <section className="flex flex-col gap-3">
      <Group
        title={t('widgets.settings.layouts.title')}
        description={t('widgets.settings.layouts.description')}
        action={
          <Button
            onClick={() => change(t('widgets.settings.layouts.was_reset'), resetLayout)}
            icon={<RotateCcwIcon />}
            label={t('widgets.settings.layouts.reset')}
          />
        }
      />

      <div className="-mx-2 grid grid-cols-5 gap-1 max-md:grid-cols-2">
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
    </section>
  );
}
