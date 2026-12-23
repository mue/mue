import { useState } from 'react';
import {
  MdExplore,
  MdOutlineExtensionOff,
  MdSendTimeExtension,
  MdUpdate,
  MdViewList,
  MdViewModule,
} from 'react-icons/md';
import Modal from 'react-modal';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { CustomActions, Header } from '@/components/settings/header';
import { API_URL } from '@/config/constants';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { install } from '@/features/marketplace/api/install';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { SideloadFailedModal } from '@/features/marketplace/components/sideload-failed-modal';
import { Items } from '@/features/marketplace/components/items';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { emptyItems, emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';
import { getRawSetting, setRawSetting } from '@/lib/settings';

type Sideload = MarketplaceItem & {
  photos?: { url?: { default?: string }; photographer?: string; location?: string }[];
  quotes?: { quote?: string; author?: string }[];
};

const readInstalled = (): MarketplaceItem[] => JSON.parse(getRawSetting('installed') || '[]');

const sorted = (value: string | null) => {
  const items = readInstalled();
  if (value === 'newest') return items.reverse();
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

const changed = () => window.dispatchEvent(new Event('installedAddonsChanged'));

const viewButton =
  'flex size-10 cursor-pointer items-center justify-center rounded-[8px] border-0 p-0 text-[20px] select-none transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/50';

const problem = (input: Sideload) => {
  if (!input.name) return 'marketplace.library.sideload.errors.no_name';
  if (!input.author) return 'marketplace.library.sideload.errors.no_author';
  if (!input.type) return 'marketplace.library.sideload.errors.no_type';
  if (!input.version) return 'marketplace.library.sideload.errors.no_version';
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
  const navigate = useNavigate();
  const [installed, setInstalled] = useState(() => sorted(getRawSetting('sortAddons')));
  const [failure, setFailure] = useState<string | null>(null);
  const [view, setView] = useState<'grid' | 'list'>(
    getRawSetting('addonsViewType') === 'list' ? 'list' : 'grid',
  );

  const sideload = (input: Sideload) => {
    const error = problem(input);
    if (error) {
      setFailure(t(error));
      return;
    }
    install(input.type, input, true, false);
    toast(t('toasts.installed'));
    postEvent('marketplace', 'Sideload');
    setInstalled(readInstalled());
    changed();
  };

  const checkUpdates = async () => {
    const results = await Promise.all(
      installed
        .filter((item) => item.id)
        .map(async (item) => {
          try {
            const response = await fetch(`${API_URL}/marketplace/item/${item.id}`);
            const { data } = await response.json();
            return data?.version !== item.version;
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
    try {
      installed.forEach((item) => uninstall(item.type, item.name));
    } catch {}
    setRawSetting('installed', JSON.stringify([]));
    toast(t('toasts.uninstalled_all'));
    setInstalled([]);
    changed();
  };

  const remove = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    setInstalled(readInstalled());
    changed();
  };

  const switchView = (type: 'grid' | 'list') => {
    setView(type);
    setRawSetting('addonsViewType', type);
  };

  const sideloadButton = (
    <Button
      type="settings"
      onClick={() => document.getElementById('file-input')?.click()}
      icon={<MdSendTimeExtension />}
      label={t('marketplace.library.sideload.title')}
    />
  );

  const sideloadElements = (
    <>
      <Modal
        closeTimeoutMS={100}
        onRequestClose={() => setFailure(null)}
        isOpen={failure !== null}
        className="Modal resetmodal mainModal resetmodal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <SideloadFailedModal modalClose={() => setFailure(null)} reason={failure ?? ''} />
      </Modal>
      <FileUpload
        id="file-input"
        type="settings"
        accept="application/json"
        loadFunction={(file: string) => sideload(JSON.parse(file))}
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
        <div className={emptyItems}>
          <div className={emptyNewMessage}>
            <MdOutlineExtensionOff />
            <span className={titleStyle}>{t('marketplace.library.empty.title')}</span>
            <span className={subtitleStyle}>{t('marketplace.library.empty.description')}</span>
            <Button
              type="collection"
              onClick={() => navigate('/discover/all')}
              icon={<MdExplore />}
              label={t('marketplace.library.get_some')}
            />
          </div>
        </div>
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
            icon={<MdUpdate />}
            label={t('marketplace.library.check_updates')}
          />
          <Button
            type="settings"
            onClick={removeAll}
            icon={<MdOutlineExtensionOff />}
            label={t('marketplace.library.remove_all')}
          />
        </CustomActions>
      </Header>
      <div className="mb-[15px] flex items-center justify-between gap-[15px]">
        <Dropdown
          label={t('marketplace.library.sort.title')}
          name="sortAddons"
          onChange={(value) => {
            setInstalled(sorted(value));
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
              ['grid', MdViewModule],
              ['list', MdViewList],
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

export default Added;
