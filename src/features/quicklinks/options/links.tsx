import { PlusIcon, UnlinkIcon } from 'lucide-react';
import { useState } from 'react';

import { panelRows } from '@/components/classes';
import { AddModal, type LinkValues } from '@/components/modals/add-modal';
import { Group } from '@/components/settings/group';
import { Header, useInEditorPanel } from '@/components/settings/header';
import { SortableRow } from '@/components/settings/sortable-row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { SmartIcon } from '@/components/ui/smart-icon';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { isValidUrl } from '@/utils/links/is-valid-url';
import { withProtocol } from '@/utils/links/with-protocol';

import { getTitleFromUrl } from '@/features/quicklinks/api/links/get-title-from-url';
import { addGroup } from '@/features/quicklinks/api/links/groups';
import { AddGroupButton, LinkGroups } from '@/features/quicklinks/options/link-groups';
import { postEvent } from '@/features/stats/api/stats';

type Link = {
  key: string;
  name: string;
  url: string;
  icon?: string;
  groupId?: string | null;
  [field: string]: unknown;
};

export function Links({ page = false }: { page?: boolean }) {
  const t = useT();
  const inHeader = !useInEditorPanel() && page;
  const { setSetting } = useSettingActions();
  const scope = useWidgetScope();
  const stored = useSetting('quicklinks.links');
  const groups = useSetting('quicklinks.groups');

  const links = (Array.isArray(stored) ? stored : []) as Link[];

  const enabled = useSetting('quicklinks.enabled');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Link | null>(null);
  const [urlError, setUrlError] = useState('');
  const [iconError, setIconError] = useState('');

  const save = (next: Link[]) => {
    setSetting('quicklinks.links', next);
  };

  const close = () => setOpen(false);

  const openFor = (link: Link | null) => {
    setEditing(link);
    setUrlError('');
    setIconError('');
    setOpen(true);
  };

  const deleteLink = (key: string) => {
    save(links.filter((link) => link.key !== key));
    postEvent('feature', 'Quicklink delete');
  };

  const checked = (url: string, icon: string, iconType: string) => {
    const full = withProtocol(url.trim());
    const badAddress = !url.trim() || !isValidUrl(full);
    const badIcon = iconType === 'custom_url' && icon.length > 0 && !isValidUrl(icon);

    setUrlError(badAddress ? t('quicklinks.widget.url_error') : '');
    setIconError(badIcon ? t('quicklinks.widget.icon_error') : '');

    return badAddress || badIcon ? null : full;
  };

  const saveLink = async ({ name, url, icon, iconType, iconData, group }: LinkValues) => {
    const full = checked(url, icon, iconType);

    if (!full || (editing && !links.some(({ key }) => key === editing.key))) {
      return;
    }

    const now = Date.now();

    const values = {
      name: name || (await getTitleFromUrl(full)),
      url: full,
      icon,
      iconType: iconType || 'auto',
      iconData: iconData || null,
      groupId: group.name.trim() ? addGroup(group.name.trim(), scope) : group.id || null,
      updatedAt: now,
    };

    if (editing) {
      save(links.map((link) => (link.key === editing.key ? { ...link, ...values } : link)));
    } else {
      save([
        ...links,
        {
          ...values,
          iconFallbacks: [],
          order: links.length,
          bookmarkId: null,
          bookmarkSource: null,
          lastSynced: null,
          syncEnabled: false,
          customColor: null,
          hideLabel: false,
          key: now.toString() + Math.random().toString(36).substring(2),
          createdAt: now,
          accessCount: 0,
          lastAccessed: null,
        },
      ]);

      postEvent('feature', 'Quicklink add');
    }

    close();
  };

  const groupNames = new Map(groups.map(({ id, name }) => [id, name]));

  const addButtons = (
    <div className="flex flex-wrap gap-2">
      <AddGroupButton />

      <Button
        onClick={() => openFor(null)}
        icon={<PlusIcon />}
        label={t('quicklinks.settings.add_link')}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-2.5">
      {page && <Header title={t('quicklinks.settings.links')}>{inHeader && addButtons}</Header>}

      {(!inHeader || links.length === 0) && (
        <Group title={!page && t('quicklinks.settings.title')} action={!inHeader && addButtons}>
          {links.length === 0 && (
            <EmptyState
              icon={<UnlinkIcon />}
              title={t('quicklinks.settings.empty')}
              description={t('message.settings.empty.description')}
            />
          )}
        </Group>
      )}

      {links.length > 0 && (
        <Sortable items={links} getId={(link) => link.key} onChange={save}>
          <ul className={panelRows}>
            {links.map((link) => (
              <SortableRow
                key={link.key}
                id={link.key}
                icon={<SmartIcon item={link} size={24} />}
                title={link.name}
                url={[groupNames.get(link.groupId ?? ''), link.url].filter(Boolean).join(' · ')}
                disabled={!enabled}
                onEdit={() => openFor(link)}
                onRemove={() => deleteLink(link.key)}
              />
            ))}
          </ul>
        </Sortable>
      )}

      <LinkGroups disabled={!enabled} />

      <Modal open={open} onClose={close} title={t('quicklinks.settings.title')}>
        <AddModal
          link={editing}
          groups={groups}
          urlError={urlError}
          iconError={iconError}
          onSave={saveLink}
          onClose={close}
        />
      </Modal>
    </div>
  );
}
