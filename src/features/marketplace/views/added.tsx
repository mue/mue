import { Button as UIButton, IconButton } from '@mue/ui/button';
import { Menu } from '@mue/ui/menu';
import { Segmented } from '@mue/ui/segmented';
import { TabPanel } from '@mue/ui/tabs';
import { cn } from 'cn';
import {
  CompassIcon,
  EllipsisIcon,
  Grid3x3Icon,
  LinkIcon,
  ListIcon,
  PackageOpenIcon,
  PackagePlusIcon,
  PlusIcon,
  RefreshCwIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { PageTabs } from '@/components/ui/page-tabs';
import { appState, setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';
import { isRecord } from '@/utils/values/is-record';
import { matchesText } from '@/utils/values/matches-text';

import { countUses } from '@/features/custom/api/packs';
import { install } from '@/features/marketplace/api/install/install';
import { installedToast } from '@/features/marketplace/api/install/installed-toast';
import { removePacks, uninstallWithUndo } from '@/features/marketplace/api/install/uninstall';
import { updatePacks } from '@/features/marketplace/api/updates/update-packs';
import { Items } from '@/features/marketplace/components/items/items';
import { SideloadFailedModal } from '@/features/marketplace/components/packs/sideload-failed-modal';
import { NoMatches } from '@/features/marketplace/components/states/no-matches';
import { useWaitingUpdates } from '@/features/marketplace/hooks/use-waiting-updates';
import { packId, packName, useInstalled } from '@/features/marketplace/library';
import { packPath } from '@/features/marketplace/pack-path';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';
import { isBackup } from '@/features/settings/api/files/import';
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
    return items.sort((a, b) => packName(a).toLowerCase().localeCompare(packName(b).toLowerCase()));
  }

  if (value === 'recently-updated') {
    return items.sort(
      (a, b) => new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime(),
    );
  }

  return items;
};

const problem = (input: Sideload) => {
  if (isBackup(input)) {
    return 'marketplace.library.sideload.errors.backup';
  }

  if (!input.name) {
    return 'marketplace.library.sideload.errors.no_name';
  }

  if (!input.author) {
    return 'marketplace.library.sideload.errors.no_author';
  }

  if (!(input.type in typeKeys)) {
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

const types = ['widgets', 'photo_packs', 'quote_packs', 'preset_settings'] as const;

const FULL_TURN = 1000;

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

type Filter = 'all' | (typeof types)[number];

export function Added() {
  const t = useT();
  const library = useInstalled();
  const sort = useStore(appState, (state) => state.librarySort);
  const view = useStore(appState, (state) => (state.libraryView === 'list' ? 'list' : 'grid'));
  const installed = useMemo(() => sorted(library, sort), [library, sort]);

  const waiting = useWaitingUpdates();

  const [failure, setFailure] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const found = query.trim()
    ? installed.filter((item) => {
        return matchesText(query, item.display_name, item.name, item.author);
      })
    : installed;

  const countOf = (items: MarketplaceItem[], type: Filter) => {
    return type === 'all'
      ? items.length
      : items.filter((item) => typeKeys[item.type] === type).length;
  };

  const present = types.filter((type) => countOf(installed, type) > 0);
  const current = filter !== 'all' && present.includes(filter) ? filter : 'all';

  const shown = current === 'all' ? found : found.filter((item) => typeKeys[item.type] === current);

  const sideload = async (text: string) => {
    let input: Sideload;

    try {
      const parsed: unknown = JSON.parse(text);

      input = (isRecord(parsed) ? parsed : {}) as Sideload;
    } catch (error) {
      const line = /line (\d+)/.exec(String(error))?.[1];

      setFailure(
        line
          ? t('marketplace.library.sideload.errors.not_json_line', { line })
          : t('marketplace.library.sideload.errors.not_json'),
      );
      return;
    }

    if (input.type === 'widget') {
      const { receiveWidget } = await import('@/features/custom/api/receive');

      receiveWidget(input, true);
      postEvent('marketplace', 'Sideload');
      return;
    }

    const error = problem(input);

    if (error) {
      setFailure(t(error));
      return;
    }

    if (input.type === 'settings') {
      setSetupDialog({ kind: 'use', pack: { ...input, id: undefined, sideload: true } });
      return;
    }

    installedToast(install(input.type, input, { sideload: true }));
    postEvent('marketplace', 'Sideload');
  };

  const checkUpdates = async () => {
    setChecking(true);

    try {
      const [{ updated, waiting, failed }] = await Promise.all([updatePacks(), wait(FULL_TURN)]);

      if (updated) {
        toast(t('marketplace.library.updated', { count: updated }));
      } else if (failed) {
        toast(t('marketplace.library.updates_failed'));
      } else if (!waiting) {
        toast(t('marketplace.library.no_updates'));
      }
    } catch {
      toast(t('marketplace.library.updates_failed'));
    } finally {
      setChecking(false);
    }
  };

  const removeAll = () => {
    const uses = countUses(library);
    const count = library.length;

    const message = uses
      ? t('toasts.uninstalled_all_with', { count, widgets: t('custom.uses', { count: uses }) })
      : t('toasts.uninstalled_all', { count });

    undoToast(message, removePacks(library));
    postEvent('marketplace', 'Uninstall all');
  };

  const switchView = (type: 'grid' | 'list') => setAppState({ libraryView: type });

  const waitingRow = waiting > 0 && (
    <Group>
      <Row title={t('marketplace.library.waiting.title', { count: waiting })}>
        <Button
          type="primary"
          onClick={checkUpdates}
          label={t('marketplace.library.waiting.review')}
        />
      </Row>
    </Group>
  );

  const header = (
    <>
      <Header title={t('app.tabs.library')}>
        {installed.length > 0 && (
          <Button
            type="icon"
            onClick={() => void checkUpdates()}
            disabled={checking}
            icon={
              <RefreshCwIcon
                className={cn(checking && 'animate-spin motion-reduce:animate-none')}
              />
            }
            tooltipTitle={t('marketplace.library.check_updates')}
          />
        )}

        <Menu
          trigger={
            <IconButton label={t('marketplace.library.more')}>
              <EllipsisIcon />
            </IconButton>
          }
          items={[
            {
              label: t('setups.share.setup'),
              icon: <Share2Icon />,
              onSelect: () => setSetupDialog({ kind: 'share' }),
            },
            ...(installed.length > 0
              ? [
                  {
                    label: t('marketplace.library.remove_all_button'),
                    icon: <Trash2Icon />,
                    destructive: true,
                    onSelect: removeAll,
                  },
                ]
              : []),
          ]}
        />

        <Menu
          trigger={
            <UIButton>
              <PlusIcon />
              {t('marketplace.library.add')}
            </UIButton>
          }
          items={[
            {
              label: t('marketplace.library.sideload.title'),
              icon: <PackagePlusIcon />,
              onSelect: () => document.getElementById('file-input')?.click(),
            },
            {
              label: t('setups.link.title'),
              icon: <LinkIcon />,
              onSelect: () => setSetupDialog({ kind: 'link' }),
            },
          ]}
        />
      </Header>

      <FileUpload
        id="file-input"
        accept="application/json"
        onLoad={(text) => void sideload(text)}
      />

      <Modal
        open={failure !== null}
        onClose={() => setFailure(null)}
        title={t('marketplace.library.sideload.failed')}
      >
        <SideloadFailedModal modalClose={() => setFailure(null)} reason={failure ?? ''} />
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
        onUninstall={uninstallWithUndo}
        onSettings={(item) => navigate(packPath('/library/added', packId(item)))}
        onTogglePack={(enabled) =>
          toast(enabled ? t('toasts.pack_enabled') : t('toasts.pack_disabled'))
        }
      />
    ) : (
      <NoMatches query={query} />
    );

  const controls = (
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
          tooltip: t(`common.view_mode.options.${type}`),
        }))}
      />
    </div>
  );

  return (
    <>
      {header}
      {waitingRow}

      {present.length > 1 ? (
        <PageTabs
          label={t('marketplace.library.added')}
          value={current}
          onChange={setFilter}
          tabs={(['all', ...present] as const).map((type) => ({
            value: type,
            label: t(`marketplace.categories.${type}`),
            count: countOf(found, type),
          }))}
        >
          <TabPanel tabIndex={-1} value={current} className="flex flex-col gap-6">
            {controls}
            {results}
          </TabPanel>
        </PageTabs>
      ) : (
        <>
          {controls}
          {results}
        </>
      )}
    </>
  );
}
