import { cn } from 'cn';
import {
  CompassIcon,
  Grid3x3Icon,
  ListIcon,
  PackagePlusIcon,
  PackageXIcon,
  RefreshCwIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { CustomActions, Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { appState, setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';

import { install } from '@/features/marketplace/api/install';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { Items } from '@/features/marketplace/components/items';
import { SideloadFailedModal } from '@/features/marketplace/components/sideload-failed-modal';
import { useInstalled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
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

const viewButton =
  'flex size-10 cursor-pointer items-center justify-center rounded-[8px] border-0 p-0 text-[20px] select-none transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/50';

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

export function Added() {
  const t = useT();
  const library = useInstalled();
  const sort = useStore(appState, (state) => state.librarySort);
  const view = useStore(appState, (state) => (state.libraryView === 'list' ? 'list' : 'grid'));
  const installed = useMemo(() => sorted(library, sort), [library, sort]);

  const [failure, setFailure] = useState<string | null>(null);

  const sideload = (input: Sideload) => {
    const error = problem(input);

    if (error) {
      setFailure(t(error));
      return;
    }

    install(input.type, input, { sideload: true });
    toast(t('toasts.installed'));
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

    toast(t('toasts.uninstalled_all'));
  };

  const remove = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
  };

  const switchView = (type: 'grid' | 'list') => setAppState({ libraryView: type });

  const sideloadButton = (
    <Button
      type="settings"
      onClick={() => document.getElementById('file-input')?.click()}
      icon={<PackagePlusIcon />}
      label={t('marketplace.library.sideload.title')}
    />
  );

  const sideloadElements = (
    <>
      <Modal
        open={failure !== null}
        onClose={() => setFailure(null)}
        title={t('marketplace.library.sideload.failed')}
      >
        <SideloadFailedModal modalClose={() => setFailure(null)} reason={failure ?? ''} />
      </Modal>

      <FileUpload
        id="file-input"
        accept="application/json"
        onLoad={(file) => sideload(JSON.parse(file))}
      />
    </>
  );

  if (installed.length === 0) {
    return (
      <>
        <Header title={t('app.tabs.library')} report={false}>
          <CustomActions>{sideloadButton}</CustomActions>
        </Header>

        {sideloadElements}

        <EmptyState
          className={emptyItems}
          icon={<PackageXIcon />}
          title={t('marketplace.library.empty.title')}
          description={t('marketplace.library.empty.description')}
        >
          <Button
            type="collection"
            onClick={() => navigate('/discover/all')}
            icon={<CompassIcon />}
            label={t('marketplace.library.get_some')}
          />
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <Header title={t('marketplace.library.added')} report={false}>
        <CustomActions>
          {sideloadButton}
          {sideloadElements}

          <Button
            type="settings"
            onClick={checkUpdates}
            icon={<RefreshCwIcon />}
            label={t('marketplace.library.check_updates')}
          />

          <Button
            type="settings"
            onClick={removeAll}
            icon={<PackageXIcon />}
            label={t('marketplace.library.remove_all')}
          />
        </CustomActions>
      </Header>

      <div className="mb-[15px] flex items-center justify-between gap-[15px]">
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
            {
              value: 'recently-updated',
              text: t('marketplace.library.recently_updated'),
            },
          ]}
        />

        <div className="flex items-center gap-2">
          {(
            [
              ['grid', Grid3x3Icon],
              ['list', ListIcon],
            ] as const
          ).map(([type, Icon]) => (
            <button
              key={type}
              type="button"
              onClick={() => switchView(type)}
              aria-label={t(`common.view_mode.options.${type}`)}
              aria-pressed={view === type}
              className={cn(
                viewButton,
                view === type
                  ? 'bg-white text-black hover:bg-[#f0f0f0]'
                  : 'bg-modal-active text-glass-muted hover:bg-white/15 hover:text-glass-foreground',
              )}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>

      <Items
        items={installed}
        isAdded
        toggleFunction={(item) => {
          navigate(`/discover/item/${item.id || item.name}`);
          postEvent('marketplace', 'ItemPage viewed');
        }}
        onUninstall={remove}
        onTogglePack={(_, enabled) =>
          toast(enabled ? t('toasts.pack_enabled') : t('toasts.pack_disabled'))
        }
        viewType={view}
      />
    </>
  );
}
