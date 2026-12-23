import { IconButton } from '@mue/ui/button';
import { Segmented } from '@mue/ui/segmented';
import { TabPanel, Tabs } from '@mue/ui/tabs';
import {
  CompassIcon,
  Grid3x3Icon,
  ListIcon,
  PackageOpenIcon,
  PackagePlusIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { ConfirmModal } from '@/components/modals/confirm-modal';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Hint } from '@/components/ui/hint';
import { Modal } from '@/components/ui/modal';
import { appState, setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';

import { install } from '@/features/marketplace/api/install';
import { installedToast } from '@/features/marketplace/api/installed-toast';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { Items } from '@/features/marketplace/components/items';
import { SideloadFailedModal } from '@/features/marketplace/components/sideload-failed-modal';
import { useInstalled } from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';
import { postEvent } from '@/features/stats/api/stats';

type Sideload = MarketplaceItem & {
  photos?: { url?: { default?: string }; photographer?: string; location?: string }[];
  quotes?: { quote?: string; author?: string }[];
};

const sorted = (installed: MarketplaceItem[], value: string) => {
  const items = [...installed];

  if (value === 'newest') {
    return items.reverse();
  }

  if (value === 'a-z') {
    return items.sort((a, b) =>
      (a.display_name || a.name || '')
        .toLowerCase()
        .localeCompare((b.display_name || b.name || '').toLowerCase()),
    );
  }

  if (value === 'recently-updated') {
    return items.sort(
      (a, b) => new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime(),
    );
  }

  return items;
};

const problem = (input: Sideload) => {
  if (!input.name) {
    return 'marketplace.library.sideload.errors.no_name';
  }

  if (!input.author) {
    return 'marketplace.library.sideload.errors.no_author';
  }

  if (!input.type) {
    return 'marketplace.library.sideload.errors.no_type';
  }

  if (!input.version) {
    return 'marketplace.library.sideload.errors.no_version';
  }

  const photo = input.photos?.[0];

  if (input.type === 'photos' && (!photo?.url?.default || !photo.photographer || !photo.location)) {
    return 'marketplace.library.sideload.errors.invalid_photos';
  }

  const quote = input.quotes?.[0];

  if (input.type === 'quotes' && (!quote?.quote || !quote.author)) {
    return 'marketplace.library.sideload.errors.invalid_quotes';
  }

  return null;
};

const types = ['photo_packs', 'quote_packs', 'preset_settings'] as const;

type Filter = 'all' | (typeof types)[number];

const matches = (item: MarketplaceItem, query: string) => {
  const needle = query.trim().toLowerCase();

  return [item.display_name, item.name, item.author].some((text) =>
    text?.toLowerCase().includes(needle),
  );
};

export function Added() {
  const t = useT();
  const library = useInstalled();
  const sort = useStore(appState, (state) => state.librarySort);
  const view = useStore(appState, (state) => (state.libraryView === 'list' ? 'list' : 'grid'));
  const installed = useMemo(() => sorted(library, sort), [library, sort]);

  const [failure, setFailure] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const found = query.trim() ? installed.filter((item) => matches(item, query)) : installed;

  const countOf = (items: MarketplaceItem[], type: Filter) => {
    return type === 'all'
      ? items.length
      : items.filter((item) => typeKeys[item.type] === type).length;
  };

  const present = types.filter((type) => countOf(installed, type) > 0);
  const current = filter !== 'all' && present.includes(filter) ? filter : 'all';

  const shown = current === 'all' ? found : found.filter((item) => typeKeys[item.type] === current);

  const sideload = (input: Sideload) => {
    const error = problem(input);

    if (error) {
      setFailure(t(error));
      return;
    }

    installedToast(install(input.type, input, { sideload: true }));
    postEvent('marketplace', 'Sideload');
  };

  const checkUpdates = async () => {
    const results = await Promise.all(
      installed
        .filter((item) => item.id)
        .map(async (item) => {
          try {
            const latest = await fetchMarketplaceItem(item.id!);

            return latest.version !== item.version;
          } catch {
            return false;
          }
        }),
    );

    const updates = results.filter(Boolean).length;

    toast(
      updates > 0
        ? t('marketplace.library.updates_available', { amount: updates })
        : t('marketplace.library.no_updates'),
    );
  };

  const removeAll = () => {
    for (const item of installed) {
      uninstall(item.type, item.name);
    }

    setRemoving(false);
    toast(t('toasts.uninstalled_all'));
  };

  const remove = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
  };

  const switchView = (type: 'grid' | 'list') => setAppState({ libraryView: type });

  const removeAllTitle = t('marketplace.library.remove_all');

  const header = (
    <>
      <Header
        title={t('app.tabs.library')}
        description={
          installed.length > 0 &&
          t('background.settings.source.pack_count', { count: installed.length })
        }
      >
        {installed.length > 0 && (
          <Button
            onClick={checkUpdates}
            icon={<RefreshCwIcon />}
            label={t('marketplace.library.check_updates')}
          />
        )}

        <Button
          onClick={() => document.getElementById('file-input')?.click()}
          icon={<PackagePlusIcon />}
          label={t('marketplace.library.sideload.title')}
        />

        {installed.length > 0 && (
          <Hint label={removeAllTitle}>
            <IconButton label={removeAllTitle} onClick={() => setRemoving(true)}>
              <Trash2Icon />
            </IconButton>
          </Hint>
        )}
      </Header>

      <FileUpload
        id="file-input"
        accept="application/json"
        onLoad={(file) => sideload(JSON.parse(file))}
      />

      <Modal
        open={failure !== null}
        onClose={() => setFailure(null)}
        title={t('marketplace.library.sideload.failed')}
      >
        <SideloadFailedModal modalClose={() => setFailure(null)} reason={failure ?? ''} />
      </Modal>

      <Modal open={removing} onClose={() => setRemoving(false)} title={removeAllTitle}>
        <ConfirmModal
          title={removeAllTitle}
          description={t('marketplace.library.remove_all_confirm')}
          icon={<Trash2Icon />}
          label={t('common.actions.remove')}
          onConfirm={removeAll}
          modalClose={() => setRemoving(false)}
        />
      </Modal>
    </>
  );

  if (installed.length === 0) {
    return (
      <>
        {header}

        <EmptyState
          className={emptyItems}
          icon={<PackageOpenIcon />}
          title={t('marketplace.library.empty.title')}
          description={t('marketplace.library.empty.description')}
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

  const results =
    shown.length > 0 ? (
      <Items
        items={shown}
        view={view}
        onOpen={(item) => {
          navigate(`/discover/item/${item.id || item.name}`);
          postEvent('marketplace', 'ItemPage viewed');
        }}
        onUninstall={remove}
        onTogglePack={(enabled) =>
          toast(enabled ? t('toasts.pack_enabled') : t('toasts.pack_disabled'))
        }
      />
    ) : (
      <EmptyState
        icon={<SearchIcon />}
        title={t('marketplace.library.no_results.title')}
        description={t('marketplace.library.no_results.description')}
      />
    );

  return (
    <>
      {header}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 basis-60">
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('marketplace.library.search')}
          />
        </div>

        <Dropdown
          label={t('marketplace.library.sort.title')}
          value={sort}
          onChange={(value) => {
            setAppState({ librarySort: value });
            postEvent('marketplace', 'Sort');
          }}
          items={[
            { value: 'newest', text: t('marketplace.library.sort.options.newest') },
            { value: 'a-z', text: t('marketplace.library.sort.options.name_asc') },
            { value: 'recently-updated', text: t('marketplace.library.recently_updated') },
          ]}
        />

        <Segmented
          label={t('common.view_mode.title')}
          value={view}
          onChange={switchView}
          options={(
            [
              ['grid', Grid3x3Icon],
              ['list', ListIcon],
            ] as const
          ).map(([type, Icon]) => ({
            value: type,
            icon: <Icon aria-hidden />,
            label: <span className="sr-only">{t(`common.view_mode.options.${type}`)}</span>,
          }))}
        />
      </div>

      {present.length > 1 ? (
        <Tabs
          label={t('marketplace.library.added')}
          value={current}
          onChange={setFilter}
          className="-mt-3"
          tabs={(['all', ...present] as const).map((type) => ({
            value: type,
            label: t(`marketplace.categories.${type}`),
            count: countOf(found, type),
          }))}
        >
          <TabPanel value={current} className="pt-5">
            {results}
          </TabPanel>
        </Tabs>
      ) : (
        results
      )}
    </>
  );
}
