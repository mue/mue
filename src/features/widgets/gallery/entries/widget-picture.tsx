import type { Recipe } from '@mue/widget-kit/recipe';
import { cn } from 'cn';
import { type ReactNode, Suspense, useLayoutEffect, useRef, useState } from 'react';

import { useT } from '@/lib/i18n';
import { SampleSettings, WidgetScope } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import type { RecipeSample } from '@/features/custom/api/recipe';
import { RecipeIcon } from '@/features/custom/components/recipe-icon';
import { SampleWidget } from '@/features/custom/components/sample-widget';
import { useLibrary } from '@/features/marketplace/library';
import { DateWidget } from '@/features/time/date';
import { WidgetGroup } from '@/features/widgets/group/widget-group';
import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';
import { VIEWS } from '@/features/widgets/registry/views';
import type { WidgetChoice } from '@/features/widgets/registry/widget-types';

const ROOM = { width: 28, height: 24 };

const LEAST = 0.5;

function useScale(crop: boolean) {
  const stage = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(0);
  const [tall, setTall] = useState(false);

  useLayoutEffect(() => {
    const outer = stage.current;
    const inner = content.current;

    if (!outer || !inner) {
      return;
    }

    const fit = () => {
      if (inner.offsetWidth && inner.offsetHeight) {
        const across = (outer.clientWidth - ROOM.width) / inner.offsetWidth;
        const down = (outer.clientHeight - ROOM.height) / inner.offsetHeight;
        const cropped = crop && down < LEAST;

        setTall(cropped);
        setScale(Math.min(1, across, cropped ? LEAST : down));
      }
    };

    const observer = new ResizeObserver(fit);

    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [crop]);

  return { stage, content, scale, tall };
}

type StageProps = { crop?: boolean; children: ReactNode };

function PictureStage({ crop = false, children }: StageProps) {
  const { stage, content, scale, tall } = useScale(crop);

  return (
    <div
      ref={stage}
      inert
      aria-hidden
      className="relative isolate h-24 overflow-hidden rounded-[8px] bg-(--stage) text-center [--stage:#2e2e2e] dark:[--stage:var(--muted)] text-[24px] leading-normal text-white [text-shadow:0_0_20px_rgb(0_0_0/30%)] **:animate-none!"
    >
      <div
        ref={content}
        data-glide
        data-widget-picture
        className={cn(
          'absolute left-1/2 flex w-max origin-top flex-col items-center transition-[scale] duration-300 ease-out-expo group-hover/card:scale-104 motion-reduce:transition-none',
          tall ? 'top-3' : 'top-1/2 origin-center',
          !scale && 'opacity-0',
        )}
        style={{ translate: `-50% ${tall ? 0 : -50}%`, transform: `scale(${scale || 1})` }}
      >
        <Suspense fallback={null}>{children}</Suspense>
      </div>

      {tall && (
        <span className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-(--stage) to-transparent" />
      )}
    </div>
  );
}

type SampleProps = {
  type: WidgetType;
  settings?: Record<string, unknown>;
  size?: number;
  children: ReactNode;
};

export function Sample({ type, settings, size, children }: SampleProps) {
  const t = useT();
  const { defaults, sample } = WIDGETS[type];

  return (
    <WidgetScope value={`sample-${type}`}>
      <SampleSettings
        value={{
          type,
          size,
          settings: { ...defaults, ...sample?.(t), ...settings, enabled: true },
        }}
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

type RecipePictureProps = { recipe: Recipe; title: string; sample?: RecipeSample };

export function RecipeSamplePicture(props: RecipePictureProps) {
  return (
    <PictureStage crop>
      <Sample type="custom" settings={{ name: props.title }}>
        <SampleWidget {...props} />
      </Sample>
    </PictureStage>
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
