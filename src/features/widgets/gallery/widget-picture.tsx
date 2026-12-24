import { cn } from 'cn';
import { Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { useT } from '@/lib/i18n';
import { SampleSettings, WidgetScope } from '@/lib/settings';

import { Photo } from '@/features/background/components/photo';
import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { RecipeIcon } from '@/features/custom/components/recipe-icon';
import { useLibrary } from '@/features/marketplace/library';
import { DateWidget } from '@/features/time/date';
import { WidgetGroup } from '@/features/widgets/components/widget-group';
import { WIDGETS, type WidgetType } from '@/features/widgets/definitions';
import { VIEWS } from '@/features/widgets/views';
import type { WidgetChoice } from '@/features/widgets/widget-types';

const ROOM = { width: 28, height: 24 };

function useScale() {
  const stage = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const outer = stage.current;
    const inner = content.current;

    if (!outer || !inner) {
      return;
    }

    const fit = () => {
      if (inner.offsetWidth && inner.offsetHeight) {
        setScale(
          Math.min(
            1,
            (outer.clientWidth - ROOM.width) / inner.offsetWidth,
            (outer.clientHeight - ROOM.height) / inner.offsetHeight,
          ),
        );
      }
    };

    const observer = new ResizeObserver(fit);

    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return { stage, content, scale };
}

export function PictureStage({ children }: { children: ReactNode }) {
  const { stage, content, scale } = useScale();

  return (
    <div
      ref={stage}
      inert
      aria-hidden
      className="relative isolate h-32 overflow-hidden rounded-[8px] text-center text-[24px] leading-normal text-white [text-shadow:0_0_20px_rgb(0_0_0/30%)] **:animate-none!"
    >
      <Photo />

      <div
        ref={content}
        className={cn(
          'absolute top-1/2 left-1/2 flex w-max flex-col items-center',
          !scale && 'opacity-0',
        )}
        style={{ transform: `translate(-50%, -50%) scale(${scale || 1})` }}
      >
        <Suspense fallback={null}>{children}</Suspense>
      </div>
    </div>
  );
}

type SampleProps = { type: WidgetType; settings?: Record<string, unknown>; children: ReactNode };

function Sample({ type, settings, children }: SampleProps) {
  const t = useT();
  const { defaults, sample } = WIDGETS[type];

  return (
    <WidgetScope value={`sample-${type}`}>
      <SampleSettings
        value={{ type, settings: { ...defaults, ...sample?.(t), ...settings, enabled: true } }}
      >
        {children}
      </SampleSettings>
    </WidgetScope>
  );
}

function GroupPicture() {
  const Clock = VIEWS.time.component!;

  return (
    <WidgetGroup position={null} empty={false}>
      <Sample type="time">
        <Clock preview />
      </Sample>

      <Sample type="date">
        <DateWidget preview />
      </Sample>
    </WidgetGroup>
  );
}

function RecipePicture({ id }: { id: string }) {
  const recipe = useLibrary((library) => recipeOf(findRecipePack(id, library)));

  if (!recipe || recipe.data) {
    return (
      <span className="glass grid size-16 place-items-center text-[30px]">
        <RecipeIcon recipe={id} />
      </span>
    );
  }

  const Custom = VIEWS.custom.component!;

  return (
    <Sample type="custom" settings={{ recipe: id }}>
      <Custom preview />
    </Sample>
  );
}

export function WidgetPicture({ type, variant, recipe }: WidgetChoice) {
  if (recipe) {
    return (
      <PictureStage>
        <RecipePicture id={recipe} />
      </PictureStage>
    );
  }

  const settings = variant ? WIDGETS[type].variants?.[variant]?.settings : undefined;

  return <SamplePicture type={type} settings={settings} />;
}

type PictureProps = { type: WidgetType; settings?: Record<string, unknown> };

export function SamplePicture({ type, settings }: PictureProps) {
  const Component = VIEWS[type].component ?? GroupPicture;

  return (
    <PictureStage>
      <Sample type={type} settings={settings}>
        <Component preview />
      </Sample>
    </PictureStage>
  );
}
