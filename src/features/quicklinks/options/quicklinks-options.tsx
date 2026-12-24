import { PlusIcon, UnlinkIcon } from 'lucide-react';
import { useState } from 'react';

import { panelRows } from '@/components/classes';
import { AddModal } from '@/components/modals/add-modal';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { SortableRow } from '@/components/settings/sortable-row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { SmartIcon } from '@/components/ui/smart-icon';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';
import { withProtocol } from '@/utils/with-protocol';

import { AppLinks } from '@/features/quicklinks/options/app-links';
import { subPages } from '@/features/quicklinks/options/quicklinks-subpages';
import type { SectionProps } from '@/features/settings/settings';
import { postEvent } from '@/features/stats/api/stats';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

type Link = {
  key: string;
  name: string;
  url: string;
  icon?: string;
  [field: string]: unknown;
};

function Links({ titled = true }: { titled?: boolean }) {
  const t = useT();
  const { setSetting } = useSettingActions();
  const stored = useSetting('quicklinks.links');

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

  const addLink = async (
    name: string,
    url: string,
    icon: string,
    iconType = 'auto',
    iconData: unknown = null,
  ) => {
    const full = withProtocol(url);

    if (!isValidUrl(full)) {
      setUrlError(t('quicklinks.widget.url_error'));
      return;
    }

    if (iconType === 'custom_url' && icon.length > 0 && !isValidUrl(icon)) {
      setIconError(t('quicklinks.widget.icon_error'));
      return;
    }

    const now = Date.now();

    save([
      ...links,
      {
        name: name || (await getTitleFromUrl(full)),
        url: full,
        icon: icon || '',
        iconType: iconType || 'auto',
        iconData: iconData || null,
        iconFallbacks: [],
        groupId: null,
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
    iconType = 'auto',
    iconData: unknown = null,
  ) => {
    if (!links.some((link) => link.key === original.key)) {
      return;
    }

    const title = name || (await getTitleFromUrl(url));

    save(
      links.map((link) =>
        link.key === original.key
          ? {
              ...link,
              name: title,
              url,
              icon: icon || '',
              iconType: iconType || 'auto',
              iconData: iconData || null,
              updatedAt: Date.now(),
            }
          : link,
      ),
    );

    close();
  };

  return (
    <div className="flex flex-col gap-2.5">
      <Group
        title={titled && t('quicklinks.settings.title')}
        action={
          <Button
            onClick={() => setOpen(true)}
            icon={<PlusIcon />}
            label={t('quicklinks.settings.add_link')}
          />
        }
      >
        {links.length === 0 && (
          <EmptyState
            icon={<UnlinkIcon />}
            title={t('quicklinks.settings.empty')}
            description={t('message.settings.empty.description')}
          />
        )}
      </Group>

      {links.length > 0 && (
        <Sortable items={links} getId={(link) => link.key} onChange={save}>
          <ul className={panelRows}>
            {links.map((link) => (
              <SortableRow
                key={link.key}
                id={link.key}
                icon={<SmartIcon item={link} size={24} />}
                title={link.name}
                url={link.url}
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

      <Modal open={open} onClose={close} title={t('quicklinks.settings.title')}>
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
    </div>
  );
}

function ShowRow() {
  const t = useT();
  const show = useSetting('quicklinks.show');
  const showTitle = t('quicklinks.settings.show.title');

  return (
    <>
      <Row title={showTitle}>
        <Segmented
          label={showTitle}
          name="quicklinks.show"
          options={(['page', 'button'] as const).map((value) => ({
            value,
            label: t(`quicklinks.settings.show.options.${value}`),
          }))}
        />
      </Row>

      {show === 'button' && (
        <SwitchRow name="quicklinks.hover" title={t('widgets.settings.hover')} />
      )}
    </>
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

      <ShowRow />
    </>
  );
}

export function QuickLinksOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();

  if (currentSubSection === 'links') {
    return (
      <>
        <Header title={t('quicklinks.settings.links')} />
        <Links titled={false} />
      </>
    );
  }

  if (currentSubSection && currentSubSection in subPages) {
    const SubPage = subPages[currentSubSection as keyof typeof subPages];

    return <SubPage />;
  }

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="quicklinks.enabled">
        <Links />
        <AppLinks />

        <Group>
          <ShowRow />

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
              description={t(`quicklinks.settings.${key}.description`)}
              onClick={() => onSubSectionChange(page, sectionName)}
            />
          ))}
        </Group>
      </PreferencesWrapper>
    </>
  );
}
