import type { IconName } from '@mue/widget-kit/recipe';
import { BlocksIcon } from 'lucide-react';
import { lazy, Suspense } from 'react';

import { findRecipePack } from '@/features/custom/api/packs';
import { useLibrary } from '@/features/marketplace/library';

const DrawnIcon = lazy(() =>
  import('@mue/widget-kit/view').then((module) => ({ default: module.WidgetIcon })),
);

export function NamedIcon({ name, className }: { name?: string; className?: string }) {
  const fallback = <BlocksIcon aria-hidden className={className} />;

  return name ? (
    <Suspense fallback={fallback}>
      <DrawnIcon name={name as IconName} className={className} />
    </Suspense>
  ) : (
    fallback
  );
}

export function RecipeIcon({ recipe, className }: { recipe: unknown; className?: string }) {
  const name = useLibrary((library) => findRecipePack(recipe, library)?.icon);

  return <NamedIcon name={name} className={className} />;
}
