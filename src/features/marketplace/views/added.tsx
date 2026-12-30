import { TabPanel } from '@mue/ui/tabs';
import { CompassIcon, PackageOpenIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageTabs } from '@/components/ui/page-tabs';
import { appState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';

import { uninstallWithUndo } from '@/features/marketplace/api/install/uninstall';
import { Items } from '@/features/marketplace/components/items/items';
import { LibraryControls } from '@/features/marketplace/components/library/library-controls';
import { LibraryHeader } from '@/features/marketplace/components/library/library-header';
import { NoMatches } from '@/features/marketplace/components/states/no-matches';
import { useCheckUpdates } from '@/features/marketplace/hooks/use-check-updates';
import { useLibraryItems } from '@/features/marketplace/hooks/use-library-items';
import { useWaitingUpdates } from '@/features/marketplace/hooks/use-waiting-updates';
import { packId, useInstalled } from '@/features/marketplace/library';
import { packPath } from '@/features/marketplace/pack-path';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { postEvent } from '@/features/stats/api/stats';

const openItem = (item: MarketplaceItem) => {
  navigate(`/discover/item/${packId(item)}`);
  postEvent('marketplace', 'ItemPage viewed');
};

export function Added() {
  const t = useT();
  const empty = useInstalled().length === 0;
  const sort = useStore(appState, (state) => state.librarySort);
  const view = useStore(appState, (state) => (state.libraryView === 'list' ? 'list' : 'grid'));
  const waiting = useWaitingUpdates();

  const { checking, check } = useCheckUpdates();
  const { query, setQuery, filter, setFilter, tabs, shown } = useLibraryItems(sort);

  const header = <LibraryHeader empty={empty} checking={checking} onCheck={() => void check()} />;

  if (empty) {
    return (
      <>
        {header}

        <EmptyState
          className={emptyItems}
          icon={<PackageOpenIcon />}
          title={t('marketplace.library.empty.title')}
        >
          <Button
            type="primary"
            onClick={() => navigate('/discover/all')}
            icon={<CompassIcon />}
            label={t('marketplace.library.get_some')}
          />
        </EmptyState>
      </>
    );
  }

  const content = (
    <>
      <LibraryControls query={query} sort={sort} view={view} onQueryChange={setQuery} />

      {shown.length > 0 ? (
        <Items
          items={shown}
          view={view}
          onOpen={openItem}
          onUninstall={uninstallWithUndo}
          onSettings={(item) => navigate(packPath('/library/added', packId(item)))}
          onTogglePack={(enabled) =>
            toast(enabled ? t('toasts.pack_enabled') : t('toasts.pack_disabled'))
          }
        />
      ) : (
        <NoMatches query={query} />
      )}
    </>
  );

  return (
    <>
      {header}

      {waiting > 0 && (
        <Group>
          <Row title={t('marketplace.library.waiting.title', { count: waiting })}>
            <Button
              type="primary"
              onClick={() => void check()}
              label={t('marketplace.library.waiting.review')}
            />
          </Row>
        </Group>
      )}

      {tabs.length > 2 ? (
        <PageTabs
          label={t('marketplace.library.added')}
          value={filter}
          onChange={setFilter}
          tabs={tabs.map(({ category, count }) => ({
            value: category,
            label: t(`marketplace.categories.${category}`),
            count,
          }))}
        >
          <TabPanel tabIndex={-1} value={filter} className="flex flex-col gap-6">
            {content}
          </TabPanel>
        </PageTabs>
      ) : (
        content
      )}
    </>
  );
}
