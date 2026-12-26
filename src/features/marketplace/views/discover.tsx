import { useGlide } from '@mue/ui/motion';
import { TabLine, tabStateStyles, tabStyles } from '@mue/ui/tabs';
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { pageTabs } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { MARKETPLACE_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';

import type { DeepLink } from '@/app/router';
import { DiscoverFrame } from '@/features/marketplace/components/discover/discover-frame';

const CATEGORIES = [
  'all',
  'widgets',
  'photo_packs',
  'quote_packs',
  'preset_settings',
  'themes',
  'collections',
] as const;

function Discover({ deepLinkData }: { deepLinkData?: DeepLink }) {
  const t = useT();
  const glide = useGlide();
  const [title, setTitle] = useState('');

  const category = CATEGORIES.find((name) => name === deepLinkData?.category) ?? 'all';
  const nested = Boolean(deepLinkData?.itemId || deepLinkData?.collection || deepLinkData?.page);

  const settings = Boolean(deepLinkData?.packSettings);

  return (
    <>
      {!settings && (
        <Header title={(nested && title) || t('app.tabs.discover')}>
          {!nested && (
            <Button
              type="linkButton"
              href={`${MARKETPLACE_URL}/create`}
              icon={<PlusIcon />}
              label={t('marketplace.create')}
            />
          )}
        </Header>
      )}

      <nav
        aria-label={t('app.tabs.discover')}
        className={cn(
          'flex shrink-0 flex-wrap border-0 border-b border-solid border-border',
          settings || nested ? 'hidden' : pageTabs,
        )}
      >
        {CATEGORIES.map((name) => {
          const active = category === name;
          const path = `/discover/${name}`;

          return (
            <button
              key={name}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(path, { replace: window.location.hash === `#${path}` })}
              className={cn(tabStyles, 'max-md:h-10', tabStateStyles(active))}
            >
              {t(`marketplace.categories.${name}`)}
              {active && <TabLine glide={glide} />}
            </button>
          );
        })}
      </nav>

      <DiscoverFrame category={category} link={deepLinkData} onTitleChange={setTitle} />
    </>
  );
}

export default Discover;
