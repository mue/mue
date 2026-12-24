import type { Dropped, SetupWidget } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useLanguage, useT } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';

import { useNeededRecipes } from '@/features/custom/api/use-needed-recipes';
import { install } from '@/features/marketplace/api/install';
import { addWidgets } from '@/features/setups/api/add-widgets';
import {
  contentOf,
  describeContent,
  leftOut,
  membersOf,
  titleOf,
} from '@/features/setups/api/describe';
import { pickLook } from '@/features/setups/api/look';
import { Facts } from '@/features/setups/components/facts';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { postEvent } from '@/features/stats/api/stats';

type Props = {
  widgets: SetupWidget[];
  name?: string;
  description?: string;
  dropped?: Dropped[];
  onAdded?: () => void;
  onClose: () => void;
};

export function AddDialog({ widgets: given, name, description, dropped, onAdded, onClose }: Props) {
  const t = useT();
  const language = useLanguage();

  const [look] = useState(() => pickLook(settingsStore.getState()));

  const recipes = useNeededRecipes(given);
  const { widgets } = recipes;

  const members = membersOf(widgets);
  const count = members.length;
  const list = (values: string[]) => [...new Set(values)].join(', ');

  const sites = members
    .filter(({ type, settings }) => type === 'embed' && settings?.url)
    .flatMap(({ settings }) => describeContent(settings!.url, language));

  const facts = [
    { label: t('setups.add.widgets'), value: list(members.map((widget) => t(titleOf(widget)))) },
    {
      label: t('setups.use.brings'),
      value: list(members.flatMap((widget) => contentOf(widget, language))),
    },
    { label: t('setups.use.contacts'), value: list([...recipes.sites, ...sites]) },
  ].filter(({ value }) => value);

  const add = () => {
    recipes.packs.forEach((pack) => install('widget', pack));

    const undo = addWidgets(widgets);

    onAdded?.();
    onClose();
    navigate('/');
    postEvent('marketplace', 'Shared widget added');
    undoToast(t('setups.add.added', { count }), undo);
  };

  return (
    <div className={cn(smallModal, 'max-h-[90dvh] w-[440px] overflow-y-auto')}>
      <ModalHeader title={name ?? t('setups.add.title', { count })} onClose={onClose} />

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
          onClick={add}
          icon={<PlusIcon />}
          label={t('setups.add.button')}
        />
      </div>
    </div>
  );
}
