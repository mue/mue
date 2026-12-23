import { LayoutGridIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { AddModal } from '@/components/modals/add-modal';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';
import { withProtocol } from '@/utils/with-protocol';

import type { AppLink } from '@/features/navbar/settings';
import { QuickLink } from '@/features/quicklinks/options/quicklink';
import { postEvent } from '@/features/stats/api/stats';

export function AppsOptions() {
  const t = useT();
  const links = useSetting('navbar.apps.links');

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AppLink | null>(null);
  const [urlError, setUrlError] = useState('');
  const [iconError, setIconError] = useState('');

  const save = (next: AppLink[]) => setSetting('navbar.apps.links', next);

  const close = () => {
    setAdding(false);
    setEditing(null);
  };

  const addLink = async (name: string, url: string, icon: string) => {
    const full = withProtocol(url);

    if (!isValidUrl(full)) {
      setUrlError(t('quicklinks.widget.url_error'));
      return;
    }

    setUrlError('');

    if (icon.length > 0 && !isValidUrl(icon)) {
      setIconError(t('quicklinks.widget.icon_error'));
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
    postEvent('feature', 'App link add');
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

  const deleteLink = (key: string) => {
    save(links.filter((link) => link.key !== key));
    postEvent('feature', 'App link delete');
  };

  return (
    <>
      <Group
        title={t('navbar.widget.apps.title')}
        action={
          <Button
            onClick={() => setAdding(true)}
            icon={<PlusIcon />}
            label={t('quicklinks.settings.add_link')}
          />
        }
      >
        {links.length === 0 && (
          <EmptyState
            icon={<LayoutGridIcon />}
            title={t('navbar.widget.apps.empty')}
            description={t('message.settings.empty.description')}
          />
        )}

        {links.map((link) => (
          <QuickLink
            key={link.key}
            item={link}
            startEditLink={() => setEditing(link)}
            deleteLink={deleteLink}
          />
        ))}
      </Group>

      <Modal
        open={adding || editing !== null}
        onClose={close}
        title={t('navbar.widget.apps.title')}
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
