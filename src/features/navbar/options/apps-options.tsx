import { useState, type MouseEvent } from 'react';
import Modal from 'react-modal';
import { MdAddLink } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { AddModal } from '@/components/modals/add-modal';
import { Action, Content, Row } from '@/components/settings/settings-item';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { QuickLink } from '@/features/quicklinks/options/quicklink';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';

type AppLink = { name: string; url: string; icon: string; key: string };

export function AppsOptions({ appsEnabled }: { appsEnabled: boolean }) {
  const t = useT();
  const links: AppLink[] = JSON.parse(useRawSetting('applinks') || '[]');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AppLink | null>(null);
  const [urlError, setUrlError] = useState('');
  const [iconError, setIconError] = useState('');

  const save = (next: AppLink[]) => {
    setRawSetting('applinks', JSON.stringify(next));
    EventBus.emit('refresh', 'navbar');
  };

  const close = () => {
    setAdding(false);
    setEditing(null);
  };

  const addLink = async (name: string, url: string, icon: string) => {
    const full = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    if (!isValidUrl(full)) {
      setUrlError(t('widgets.quicklinks.url_error'));
      return;
    }
    setUrlError('');
    if (icon.length > 0 && !isValidUrl(icon)) {
      setIconError(t('widgets.quicklinks.icon_error'));
      return;
    }
    setIconError('');

    save([
      ...links,
      {
        name: name || (await getTitleFromUrl(full)),
        url: full,
        icon: icon || '',
        key: Math.random().toString(36).substring(7) + 1,
      },
    ]);
    close();
    variables.stats.postEvent('feature', 'App link add');
  };

  const editLink = async (original: AppLink, name: string, url: string, icon: string) => {
    const title = name || (await getTitleFromUrl(url));
    save(
      links.map((link) =>
        link.key === original.key ? { ...link, name: title, url, icon: icon || '' } : link,
      ),
    );
    close();
  };

  const deleteLink = (key: string, event: MouseEvent) => {
    event.preventDefault();
    save(links.filter((link) => link.key !== key));
    variables.stats.postEvent('feature', 'App link delete');
  };

  return (
    <>
      <Row final inactive={!appsEnabled}>
        <Content
          title={t('widgets.navbar.apps.title')}
          subtitle={t('modals.main.settings.sections.appearance.navbar.apps_subtitle')}
        />
        <Action>
          <Button
            type="settings"
            onClick={() => setAdding(true)}
            icon={<MdAddLink />}
            label={t('modals.main.settings.sections.quicklinks.add_link')}
          />
        </Action>
      </Row>
      <div className="flex flex-col gap-[25px] pb-[50px]">
        {links.map((link) => (
          <QuickLink
            key={link.key}
            item={link}
            startEditLink={() => setEditing(link)}
            deleteLink={deleteLink}
          />
        ))}
      </div>
      <Modal
        closeTimeoutMS={100}
        onRequestClose={close}
        isOpen={adding || editing !== null}
        className="Modal resetmodal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <AddModal
          urlError={urlError}
          iconError={iconError}
          addLink={addLink}
          editLink={editLink}
          edit={editing !== null}
          editData={editing}
          closeModal={close}
        />
      </Modal>
    </>
  );
}

export default AppsOptions;
