import { imageSitesOf, newSites, sitesOf, type Problem, type Recipe } from '@mue/widget-kit/recipe';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { EyeIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { MARKETPLACE_DATA_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { undoToast } from '@/lib/undo-toast';

import { Photo } from '@/features/background/components/preview/photo';
import { addRecipe, countUses } from '@/features/custom/api/packs';
import type { RecipeSample } from '@/features/custom/api/recipe';
import { ProblemList } from '@/features/custom/components/problems-dialog';
import { NamedIcon } from '@/features/custom/components/recipe-icon';
import { RecipeWidget } from '@/features/custom/components/recipe-widget';
import { SampleWidget } from '@/features/custom/components/sample-widget';
import { install } from '@/features/marketplace/api/install/install';
import { removePacks } from '@/features/marketplace/api/install/uninstall';
import { getLibrary, packId, replacePack } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { Facts } from '@/features/setups/components/facts';
import { removeWidget } from '@/features/widgets/api/items/remove';
import { findSpace } from '@/features/widgets/editor/moving/push';
import { editorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';

const NO_OPTIONS = {};

type Props = {
  pack: MarketplaceItem;
  recipe: Recipe;
  before?: Recipe;
  notes?: Problem[];
  toLibrary?: boolean;
  onAdded?: (id: string) => void;
  onClose: () => void;
};

export function WidgetDialog({
  pack,
  recipe,
  before,
  notes = [],
  toLibrary,
  onAdded,
  onClose,
}: Props) {
  const t = useT();
  const offline = useOffline();

  const name = packTitle(pack);
  const pictures = imageSitesOf(recipe);
  const data = sitesOf({ ...recipe, images: [], view: [] });
  const added = before ? newSites(before, recipe) : [];
  const quiet = sitesOf(recipe).length === 0;

  const [preview, setPreview] = useState(false);

  const { data: sample } = useQuery({
    queryKey: ['widget-sample', pack.name],
    queryFn: ({ signal }) => {
      return fetchJSON<RecipeSample>(
        `${MARKETPLACE_DATA_URL}/widget_samples/${encodeURIComponent(pack.name)}.json`,
        { signal },
      );
    },
    enabled: !quiet && !offline && !pack.sideload,
    retry: false,
    staleTime: Infinity,
  });

  const drawn = !preview && (quiet || sample);

  const facts = [
    { label: t('custom.dialog.data'), value: data.join(', ') },
    { label: t('custom.dialog.pictures'), value: pictures.join(', ') },
    { label: t('custom.dialog.new_sites'), value: added.join(', ') },
  ].filter(({ value }) => value);

  const add = () => {
    const isNew = !getLibrary().installed.some((item) => packId(item) === packId(pack));

    if (isNew) {
      install('widget', pack, { sideload: pack.sideload });
    } else {
      replacePack(pack);
    }

    onClose();

    if (before || toLibrary) {
      return;
    }

    const id = widgetUndo.run(() => addRecipe(packId(pack)));

    if (onAdded) {
      onAdded(id);
    } else {
      findSpace(id);
      navigate(recipe.options?.length ? editorPath(id) : '/');
    }

    undoToast(t('custom.toasts.added', { name }), () => {
      removeWidget(id);

      if (isNew && countUses([pack]) === 0) {
        removePacks([pack]);
      }
    });
  };

  return (
    <div className={cn(smallModal, 'w-[440px]')}>
      <ModalHeader
        title={t(before ? 'custom.dialog.update_title' : 'custom.dialog.title', { name })}
        onClose={onClose}
      />

      {pack.description && <span className={subtitleStyle}>{pack.description}</span>}

      <figure
        aria-label={t('settings.header.preview')}
        className="relative isolate m-0 grid min-h-[180px] grid-cols-[minmax(0,max-content)] justify-center shrink-0 place-items-center overflow-hidden rounded-[12px] p-5 text-white ring-1 ring-border [text-shadow:0_0_20px_rgb(0_0_0/0.3)]"
      >
        <Photo />

        {drawn ? (
          <div inert className="relative max-w-full">
            <SampleWidget recipe={recipe} title={name} sample={sample} />
          </div>
        ) : preview ? (
          <div inert className="relative max-w-full">
            <RecipeWidget recipe={recipe} title={name} options={NO_OPTIONS} />
          </div>
        ) : (
          <div className="relative flex flex-col items-center gap-3">
            <NamedIcon name={pack.icon} className="size-10" />

            {!offline && (
              <Button
                onClick={() => setPreview(true)}
                icon={<EyeIcon />}
                label={t('custom.dialog.show_preview')}
              />
            )}
          </div>
        )}
      </figure>

      {quiet ? (
        <span className="text-[14px]">{t('custom.settings.no_sites')}</span>
      ) : (
        <>
          <Facts facts={facts} />
          <span className="text-[13px] text-pretty text-muted-foreground">
            {t('custom.dialog.sites_note')}
          </span>
        </>
      )}

      {notes.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-medium">{t('custom.problems.warnings')}</span>
          <ProblemList problems={notes} />
        </div>
      )}

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={add}
          icon={before ? undefined : <PlusIcon />}
          label={t(before ? 'custom.dialog.update' : 'setups.add.button')}
        />
      </div>
    </div>
  );
}
