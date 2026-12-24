import type { Dropped, SetupWidget } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useLanguage, useT } from '@/lib/i18n';
import { getSetting, settingsStore } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';

import { countUses, replacePack } from '@/features/custom/api/packs';
import { useNeededRecipes } from '@/features/custom/api/use-needed-recipes';
import { install } from '@/features/marketplace/api/install';
import { removePacks } from '@/features/marketplace/api/uninstall';
import { getLibrary, packId } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { addWidgets } from '@/features/setups/api/add-widgets';
import { contentOf, leftOut, membersOf, titleOf } from '@/features/setups/api/describe';
import { pickLook } from '@/features/setups/api/look';
import { sitesIn } from '@/features/setups/api/sites';
import { Facts } from '@/features/setups/components/facts';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { postEvent } from '@/features/stats/api/stats';

const widgetIds = () => getSetting('widgets.items').map(({ id }) => id);

type Props = {
  widgets: SetupWidget[];
  name?: string;
  description?: string;
  dropped?: Dropped[];
  from?: MarketplaceItem;
  updating?: boolean;
  onAdded?: (id: string) => void;
  onClose: () => void;
};

export function AddDialog({
  widgets: given,
  name,
  description,
  dropped,
  from,
  updating,
  onAdded,
  onClose,
}: Props) {
  const t = useT();
  const language = useLanguage();

  const [look] = useState(() => pickLook(settingsStore.getState()));

  const recipes = useNeededRecipes(given);
  const { widgets } = recipes;

  const members = membersOf(widgets);
  const count = members.length;
  const list = (values: string[]) => [...new Set(values)].join(', ');

  const facts = [
    { label: t('setups.add.widgets'), value: list(members.map((widget) => t(titleOf(widget)))) },
    {
      label: t('setups.use.brings'),
      value: list(members.flatMap((widget) => contentOf(widget, language))),
    },
    { label: t('setups.use.contacts'), value: list([...recipes.sites, ...sitesIn(widgets)]) },
  ].filter(({ value }) => value);

  const update = () => {
    if (from) {
      replacePack(from);
    }

    onClose();
  };

  const add = () => {
    const had = new Set(getLibrary().installed.map(packId));

    [...recipes.packs, ...(from ? [from] : [])].forEach((pack) => {
      install('widget', pack, { sideload: pack.sideload });
    });

    const packs = getLibrary().installed.filter((pack) => !had.has(packId(pack)));
    const before = new Set(widgetIds());
    const undo = addWidgets(widgets);

    onClose();

    if (onAdded) {
      onAdded(widgetIds().find((id) => !before.has(id)) ?? '');
    } else {
      navigate('/');
    }

    postEvent('marketplace', 'Shared widget added');
    undoToast(t('setups.add.added', { count }), () => {
      undo();
      removePacks(packs.filter((pack) => countUses([pack]) === 0));
    });
  };

  return (
    <div className={cn(smallModal, 'max-h-[90dvh] w-[440px] overflow-y-auto')}>
      <ModalHeader
        title={
          updating && name
            ? t('custom.dialog.update_title', { name })
            : (name ?? t('setups.add.title', { count }))
        }
        onClose={onClose}
      />

      {description && <span className={subtitleStyle}>{description}</span>}

      <SetupPreview
        setup={{ v: 1, widgets }}
        look={look}
        label={t('setups.share.preview')}
        className="shrink-0"
      />

      <Facts facts={facts} />

      {(leftOut(dropped) || recipes.leftOut) && (
        <p className="m-0 text-[13px] text-muted-foreground">{t('setups.use.left_out')}</p>
      )}

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />
        <Button
          type="primary"
          disabled={recipes.loading || widgets.length === 0}
          onClick={updating ? update : add}
          icon={updating ? undefined : <PlusIcon />}
          label={t(updating ? 'custom.dialog.update' : 'setups.add.button')}
        />
      </div>
    </div>
  );
}
