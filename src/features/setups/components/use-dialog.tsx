import type { Dropped, Setup } from '@mue/widget-kit/setup';
import { useQueries } from '@tanstack/react-query';
import { cn } from 'cn';
import { useState } from 'react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';

import { modalFooter, smallModal } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { Switch } from '@/components/ui/switch';
import { useLanguage, useT } from '@/lib/i18n';
import { settingsStore, useSetting } from '@/lib/settings';

import { useNeededRecipes } from '@/features/custom/api/use-needed-recipes';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { getLibrary, packId, packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { changesOf, contentOf, leftOut, membersOf, titleOf } from '@/features/setups/api/describe';
import { setupOf } from '@/features/setups/api/preset';
import { sitesIn } from '@/features/setups/api/sites';
import { startSetup } from '@/features/setups/api/start-setup';
import { Facts } from '@/features/setups/components/facts';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { postEvent } from '@/features/stats/api/stats';
import { useWidgetNames } from '@/features/widgets/widget-types';

const BACK_DURATION = 10_000;
const PACK_TYPES = ['photos', 'quotes'];

function useMissingPacks(packs: string[] = []) {
  const offline = useSetting('app.offlineMode');
  const [missing] = useState(() => {
    const installed = getLibrary().installed.map(packId);

    return packs.filter((id) => !installed.includes(id));
  });

  return useQueries({
    queries: missing.map((id) => ({
      queryKey: ['marketplace', 'setup-pack', id],
      queryFn: () => fetchMarketplaceItem(id),
      enabled: !offline,
    })),
    combine: (results) => ({
      loading: results.some(({ isLoading }) => isLoading),
      found: results.flatMap(({ data }) => {
        return data && PACK_TYPES.includes(data.type) ? [data] : [];
      }),
    }),
  });
}

type Props = {
  pack: MarketplaceItem;
  setup?: Setup;
  dropped?: Dropped[];
  onClose: () => void;
};

export function UseDialog({ pack, setup: given, dropped, onClose }: Props) {
  const t = useT();
  const language = useLanguage();
  const nameOf = useWidgetNames();

  const [whole] = useState(() => given ?? setupOf(pack, settingsStore.getState()));
  const [current] = useState(() => settingsStore.getState());

  const recipes = useNeededRecipes(whole.widgets);
  const [withStyles, setWithStyles] = useState(true);

  const { styles, ...look } = whole.look ?? {};

  const setup = {
    ...whole,
    ...(whole.widgets && { widgets: recipes.widgets }),
    ...(styles && !withStyles && { look }),
  };
  const changes = changesOf(current, setup);
  const [withPacks, setWithPacks] = useState(true);

  const packs = useMissingPacks(setup.packs);
  const name = packName(pack);
  const named = !pack.sideload || !pack.setup || Boolean(whole.name);
  const widgets = membersOf(setup.widgets);
  const list = (values: string[]) => [...new Set(values)].join(', ');

  const facts = [
    { label: t('setups.use.shows'), value: list(widgets.map((widget) => t(titleOf(widget)))) },
    {
      label: t('setups.use.brings'),
      value: list(widgets.flatMap((widget) => contentOf(widget, language))),
    },
    { label: t('setups.use.hides'), value: list(changes.hidden.map(nameOf)) },
    { label: t('setups.use.changes'), value: list(changes.looks.map((title) => t(title))) },
    {
      label: t('setups.use.contacts'),
      value: list([...recipes.sites, ...sitesIn(setup.widgets ?? [])]),
    },
  ].filter(({ value }) => value);

  const start = () => {
    const goBack = startSetup(pack, setup, [...recipes.packs, ...(withPacks ? packs.found : [])]);

    onClose();
    navigate('/');
    postEvent('marketplace', 'Setup used');

    toast(named ? t('setups.use.used', { name }) : t('setups.use.used_unnamed'), {
      duration: BACK_DURATION,
      action: { label: t('setups.use.go_back'), onClick: goBack },
    });
  };

  return (
    <div className={cn(smallModal, 'max-h-[90dvh] w-[480px] overflow-y-auto')}>
      <ModalHeader
        title={named ? t('setups.use.title', { name }) : t('setups.use.title_unnamed')}
        onClose={onClose}
      />
      <SetupPreview setup={setup} label={t('setups.share.preview')} className="shrink-0" />
      <Facts facts={facts} />

      {styles && (
        <label className="flex cursor-pointer items-center gap-4 rounded-[10px] bg-muted px-3.5 py-2.5 text-[14px]">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{t('setups.use.styles.title')}</span>
            <span className="text-[13px] text-muted-foreground">
              {t('setups.use.styles.description')}
            </span>
          </span>

          <Switch checked={withStyles} onChange={setWithStyles} />
        </label>
      )}

      {packs.found.length > 0 && (
        <label className="flex cursor-pointer items-center gap-4 rounded-[10px] bg-muted px-3.5 py-2.5 text-[14px]">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{t('setups.use.pack_switch')}</span>
            <span className="text-[13px] text-muted-foreground">
              {packs.found.map(packName).join(', ')}
            </span>
          </span>

          <Switch checked={withPacks} onChange={setWithPacks} />
        </label>
      )}

      {(leftOut(dropped) || recipes.leftOut) && (
        <p className="m-0 text-[13px] text-muted-foreground">{t('setups.use.left_out')}</p>
      )}

      {setup.widgets && (
        <p className="m-0 text-[13px] text-pretty text-muted-foreground">{t('setups.use.kept')}</p>
      )}

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          disabled={packs.loading || recipes.loading}
          onClick={start}
          label={t('setups.use.button')}
        />
      </div>
    </div>
  );
}
