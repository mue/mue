import { evaluateRecipe, withoutHeading, type Recipe } from '@mue/widget-kit/recipe';
import { WidgetView } from '@mue/widget-kit/view';
import { useState } from 'react';

import { useLanguage } from '@/lib/i18n';

import { NoPicture, Surface } from '@/features/custom/components/recipe-widget';

export type RecipeSample = { now: string; data: Record<string, unknown> };

type Props = { recipe: Recipe; title: string; sample?: RecipeSample };

export function SampleWidget({ recipe, title, sample }: Props) {
  const language = useLanguage();
  const [now] = useState(() => (sample ? Date.parse(sample.now) : Date.now()));

  const { card, view } = evaluateRecipe(recipe, {
    options: {},
    data: sample?.data,
    saved: {},
    now,
    language,
    hour12: false,
    seed: 0,
  });

  const plain = card === 'plain';
  const shown = plain ? view : withoutHeading(view, title);

  return (
    shown && (
      <Surface plain={plain} title={title} zoom={100}>
        <WidgetView view={shown} image={NoPicture} />
      </Surface>
    )
  );
}
