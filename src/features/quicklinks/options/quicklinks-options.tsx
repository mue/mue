import { PlusIcon, UnlinkIcon } from 'lucide-react';
import { useState } from 'react';

import { panelRows } from '@/components/classes';
import { AddModal, type ChosenGroup } from '@/components/modals/add-modal';
import { Group } from '@/components/settings/group';
import { Header, useInEditorPanel } from '@/components/settings/header';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Row } from '@/components/settings/row';
import { SortableRow } from '@/components/settings/sortable-row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { SmartIcon } from '@/components/ui/smart-icon';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';
import { withProtocol } from '@/utils/with-protocol';

import { canAskBrowser } from '@/features/quicklinks/api/browser-links';
import { addGroup } from '@/features/quicklinks/api/groups';
import { AppLinks } from '@/features/quicklinks/options/app-links';
import { AddGroupButton, LinkGroups } from '@/features/quicklinks/options/link-groups';
import { subPages } from '@/features/quicklinks/options/quicklinks-subpages';
import { SourceRows } from '@/features/quicklinks/options/source-rows';
import type { SectionProps } from '@/features/settings/settings';
import { postEvent } from '@/features/stats/api/stats';
import { ShowRow } from '@/features/widgets/options/show-row';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

type Link = {
  key: string;
  name: string;
  url: string;
  icon?: string;
  groupId?: string | null;
  [field: string]: unknown;
};

function Links({ page = false }: { page?: boolean }) {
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

  const close = () => {
    setOpen(false);
    setEditing(null);
    setUrlError('');
    setIconError('');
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

  const groupIdOf = ({ id, name }: ChosenGroup) => {
    return name.trim() ? addGroup(name.trim(), scope) : id || null;
  };

  const addLink = async (
    name: string,
    url: string,
    icon: string,
    iconType: string,
    iconData: unknown,
    group: ChosenGroup,
  ) => {
    const full = checked(url, icon, iconType);

    if (!full) {
      return;
    }

    const title = name || (await getTitleFromUrl(full));
    const now = Date.now();

    save([
      ...links,
      {
        name: title,
        url: full,
        icon: icon || '',
        iconType: iconType || 'auto',
        iconData: iconData || null,
        iconFallbacks: [],
        groupId: groupIdOf(group),
        order: links.length,
        bookmarkId: null,
        bookmarkSource: null,
        lastSynced: null,
        syncEnabled: false,
        customColor: null,
        hideLabel: false,
        key: now.toString() + Math.random().toString(36).substring(2),
        createdAt: now,
        updatedAt: now,
        accessCount: 0,
        lastAccessed: null,
      },
    ]);

    close();
    postEvent('feature', 'Quicklink add');
  };

  const editLink = async (
    original: Link,
    name: string,
    url: string,
    icon: string,
    iconType: string,
    iconData: unknown,
    group: ChosenGroup,
  ) => {
    if (!links.some((link) => link.key === original.key)) {
      return;
    }

    const full = checked(url, icon, iconType);

    if (!full) {
      return;
    }

    const title = name || (await getTitleFromUrl(full));
    const groupId = groupIdOf(group);

    save(
      links.map((link) =>
        link.key === original.key
          ? {
              ...link,
              name: title,
              url: full,
              icon: icon || '',
              iconType: iconType || 'auto',
              iconData: iconData || null,
              groupId,
              updatedAt: Date.now(),
            }
          : link,
      ),
    );

    close();
  };

  const groupNames = new Map(groups.map(({ id, name }) => [id, name]));

  const addButtons = (
    <div className="flex flex-wrap gap-2">
      <AddGroupButton />

      <Button
        onClick={() => setOpen(true)}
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
                onEdit={() => {
                  setEditing(link);
                  setOpen(true);
                }}
                onRemove={() => deleteLink(link.key)}
              />
            ))}
          </ul>
        </Sortable>
      )}

      <LinkGroups disabled={!enabled} />

      <Modal open={open} onClose={close} title={t('quicklinks.settings.title')}>
        <AddModal
          urlError={urlError}
          iconError={iconError}
          addLink={addLink}
          editLink={editLink}
          edit={editing !== null}
          editData={editing}
          groups={groups}
          closeModal={close}
        />
      </Modal>
    </div>
  );
}

export function QuickLinksQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const links = useSetting('quicklinks.links');

  return (
    <>
      <PageRow
        title={t('quicklinks.settings.links')}
        value={links.length}
        onClick={() => onSubSectionChange('links', sectionName)}
      />

      <ShowRow type="quicklinks" />
    </>
  );
}

export function QuickLinksOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();

  const own = useSetting('quicklinks.source') === 'links' || !canAskBrowser();

  if (currentSubSection === 'links') {
    return <Links page />;
  }

  if (currentSubSection && currentSubSection in subPages) {
    const SubPage = subPages[currentSubSection as keyof typeof subPages];

    return <SubPage />;
  }

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="quicklinks.enabled">
        {own && <Links />}
        {own && <AppLinks />}

        <Group>
          <SourceRows />
          <ShowRow type="quicklinks" />

          {(
            [
              ['appearance', 'appearance'],
              ['display', 'display'],
              ['organisation', 'organisation'],
              ['sync', 'bookmark_sync'],
            ] as const
          ).map(([page, key]) => (
            <Row
              key={page}
              title={t(`quicklinks.settings.${key}.title`)}
              onClick={() => onSubSectionChange(page, sectionName)}
            />
          ))}
        </Group>

        <WidgetAppearance widget="quicklinks" />
      </PreferencesWrapper>
    </>
  );
}
