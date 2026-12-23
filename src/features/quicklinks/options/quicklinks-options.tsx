import { useState, type ReactNode } from 'react';
import {
  MdAddLink,
  MdLinkOff,
  MdOutlineFolderOpen,
  MdOutlineStyle,
  MdOutlineVisibility,
  MdSync,
} from 'react-icons/md';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { AddModal } from '@/components/modals/add-modal';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Section } from '@/components/settings/section';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';
import { SortableRow, sortableRows } from '@/components/settings/sortable-row';
import { EmptyState } from '@/components/ui/empty-state';
import { SmartIcon } from '@/components/ui/smart-icon';
import { Sortable } from '@/components/ui/sortable';
import { withProtocol } from '@/utils/with-protocol';

type Link = {
  key: string;
  name: string;
  url: string;
  icon?: string;
  [field: string]: unknown;
};
import { subPages } from '@/features/quicklinks/options/quicklinks-subpages';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function QuickLinksOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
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
      setIconError(t('quicklinks.widget.url_error'));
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
    if (!links.some((link) => link.key === original.key)) return;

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

  const wrap = (children: ReactNode) => (
    <PreferencesWrapper setting="quicklinks.enabled" visibilityToggle={false}>
      {children}
    </PreferencesWrapper>
  );

  if (currentSubSection && currentSubSection in subPages) {
    const SubPage = subPages[currentSubSection as keyof typeof subPages];
    return <SubPage />;
  }

  const addButton = (disabled: boolean) => (
    <Button
      type="settings"
      onClick={() => setOpen(true)}
      icon={<MdAddLink />}
      label={t('quicklinks.settings.add_link')}
      disabled={disabled}
    />
  );

  return (
    <>
      <Header
        title={t('quicklinks.settings.title')}
        setting="quicklinks.enabled"
        element=".quicklinks-container"
        visibilityToggle
      />
      <PreferencesWrapper setting="quicklinks.enabled" visibilityToggle>
        {(
          [
            ['appearance', 'appearance', <MdOutlineStyle key="icon" />],
            ['display', 'display', <MdOutlineVisibility key="icon" />],
            ['organisation', 'organisation', <MdOutlineFolderOpen key="icon" />],
            ['sync', 'bookmark_sync', <MdSync key="icon" />],
          ] as const
        ).map(([page, key, icon]) => (
          <Section
            key={page}
            title={t(`quicklinks.settings.${key}.title`)}
            subtitle={t(`quicklinks.settings.${key}.description`)}
            icon={icon}
            onClick={() => onSubSectionChange(page, sectionName)}
          />
        ))}
      </PreferencesWrapper>
      {wrap(
        <>
          <Row final>
            <Content title={t('quicklinks.settings.title')} />
            <Action>{addButton(!enabled)}</Action>
          </Row>
          {links.length === 0 && (
            <EmptyState
              icon={<MdLinkOff />}
              title={t('quicklinks.settings.empty')}
              description={t('message.settings.empty.description')}
            >
              {addButton(false)}
            </EmptyState>
          )}
        </>,
      )}
      {wrap(
        <div className="flex flex-col gap-2 pb-[50px]">
          <Sortable items={links} getId={(link) => link.key} onChange={save}>
            <ul className={sortableRows}>
              {links.map((link) => (
                <SortableRow
                  key={link.key}
                  id={link.key}
                  icon={<SmartIcon item={link} size={32} />}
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
        </div>,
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
    </>
  );
}

export default QuickLinksOptions;
