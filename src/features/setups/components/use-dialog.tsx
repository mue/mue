import type { Dropped, Setup, SetupWidget } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { modalFooter, smallModal } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { Switch } from '@/components/ui/switch';
import { useT } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { useNeededRecipes } from '@/features/custom/api/use-needed-recipes';
import { packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { startSetup } from '@/features/setups/api/apply/start-setup';
import { leftOut } from '@/features/setups/api/describe/contents';
import { sitesIn } from '@/features/setups/api/describe/sites';
import { setupOf } from '@/features/setups/api/read/preset';
import { Facts } from '@/features/setups/components/facts';
import { PagePicture } from '@/features/setups/components/page-picture';
import { useMissingPacks } from '@/features/setups/hooks/use-missing-packs';
import { postEvent } from '@/features/stats/api/stats';

const BACK_DURATION = 10_000;

const EXAMPLE_WIDGETS: SetupWidget[] = [
  { type: 'search', place: ['top-left', 16, 16] },
  { type: 'greeting', place: 'center' },
  { type: 'time', place: 'center' },
  { type: 'quote', place: 'center' },
  { type: 'todo', place: ['bottom-right', 16, 16] },
];

type ChoiceProps = {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function Choice({ title, description, checked, onChange }: ChoiceProps) {
  return (
    <label className="flex cursor-pointer items-center gap-4 rounded-[10px] bg-muted px-3.5 py-2.5 text-[14px]">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {description && <span className="text-[13px] text-muted-foreground">{description}</span>}
      </span>

      <Switch checked={checked} onChange={onChange} />
    </label>
  );
}

type Props = {
  pack: MarketplaceItem;
  setup?: Setup;
  dropped?: Dropped[];
  onClose: () => void;
};

export function UseDialog({ pack, setup: given, dropped, onClose }: Props) {
  const t = useT();

  const [whole] = useState(() => given ?? setupOf(pack, settingsStore.getState()));
  const [withStyles, setWithStyles] = useState(true);
  const [withPacks, setWithPacks] = useState(true);

  const recipes = useNeededRecipes(whole.widgets);
  const packs = useMissingPacks(whole.packs);

  const { styles, ...look } = whole.look ?? {};

  const setup = {
    ...whole,
    ...(whole.widgets && { widgets: recipes.widgets }),
    ...(styles && !withStyles && { look }),
  };

  const name = packName(pack);
  const named = !pack.sideload || !pack.setup || Boolean(whole.name);

  const sites = [...new Set([...recipes.sites, ...sitesIn(setup.widgets ?? [])])].join(', ');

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
    <div className={cn(smallModal, 'w-[600px]')}>
      <ModalHeader title={named ? name : t('setups.use.title_unnamed')} onClose={onClose} />

      <PagePicture
        ownScreen
        setup={setup.widgets ? setup : { ...setup, widgets: EXAMPLE_WIDGETS }}
        packs={recipes.packs}
        label={t('setups.share.preview')}
      />

      {sites && <Facts facts={[{ label: t('setups.use.contacts'), value: sites }]} />}

      {styles && (
        <Choice
          title={t('setups.use.styles.title')}
          checked={withStyles}
          onChange={setWithStyles}
        />
      )}

      {packs.found.length > 0 && (
        <Choice
          title={t('setups.use.pack_switch')}
          description={packs.found.map(packName).join(', ')}
          checked={withPacks}
          onChange={setWithPacks}
        />
      )}

      {(leftOut(dropped) || recipes.leftOut) && (
        <p className="m-0 text-[13px] text-muted-foreground">{t('setups.use.left_out')}</p>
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
