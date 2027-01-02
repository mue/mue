import { type Place, type Setup, SETUP_VERSION } from '@mue/widget-kit/setup';
import { RotateCcwIcon } from 'lucide-react';
import { useStore } from 'zustand';

import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { schema, settingsStore } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';

import { pickLook } from '@/features/setups/api/format/look';
import { PagePicture } from '@/features/setups/components/page-picture';
import {
  applyLayout,
  LAYOUT_NAMES,
  type LayoutName,
  LAYOUTS,
  resetLayout,
} from '@/features/widgets/api/layouts';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import { InTurn } from '@/features/widgets/gallery/entries/in-turn';
import type { Column, Position } from '@/features/widgets/settings';

const PLAIN = { ...schema.background, type: 'colour' as const, colour: '#3d434d' };

const placeOf = (place: Column | Position): Place => {
  return typeof place === 'string' ? place : [place.anchor, place.x, place.y];
};

const setupFor = (name: LayoutName): Setup => ({
  v: SETUP_VERSION,
  widgets: Object.entries(LAYOUTS[name])
    .filter(([type]) => type !== 'quoteInfo')
    .map(([type, place]) => ({ type, place: placeOf(place) })),
});

export function LayoutPicture({ name }: { name: LayoutName }) {
  const { app } = useStore(settingsStore);

  return (
    <span aria-hidden className="block w-full">
      <InTurn placeholder={<span className="block aspect-[16/10] rounded-[8px] bg-muted" />}>
        <PagePicture
          setup={setupFor(name)}
          look={pickLook({
            app: { ...app, widgetColour: '' },
            background: PLAIN,
            photoInfo: schema.photoInfo,
          })}
          label=""
          className="rounded-[8px]"
        />
      </InTurn>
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
            <LayoutPicture name={name} />
            {t(`widgets.settings.layouts.options.${name}`)}
          </button>
        ))}
      </div>
    </section>
  );
}
