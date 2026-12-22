import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useState, type ComponentType, type MouseEvent, type ReactNode } from 'react';
import {
  MdAddLink,
  MdLinkOff,
  MdOutlineFolderOpen,
  MdOutlineStyle,
  MdOutlineVisibility,
  MdSync,
} from 'react-icons/md';
import Modal from 'react-modal';
import { Button as LegacyButton } from 'components/Elements';
import { AddModal as LegacyAddModal } from 'components/Elements/AddModal';
import { Checkbox, Dropdown } from 'components/Form/Settings';
import {
  Action,
  Content,
  Header,
  PreferencesWrapper,
  Row,
  Section,
} from 'components/Layout/Settings';
import variables from 'config/variables';
import { useT } from 'contexts';
import { getSetting, setSetting, useSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';
import { getTitleFromUrl, isValidUrl } from 'utils/links';
import { BookmarkService } from 'utils/quicklinks';
import { SortableList, type Link } from './components/SortableList';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  disabled?: boolean;
}>;

const AddModal = LegacyAddModal as ComponentType<{
  urlError: string;
  iconError: string;
  addLink: (name: string, url: string, icon: string, iconType?: string, iconData?: unknown) => void;
  editLink: (
    original: Link,
    name: string,
    url: string,
    icon: string,
    iconType?: string,
    iconData?: unknown,
  ) => void;
  edit: boolean;
  editData: Link | null;
  closeModal: () => void;
}>;

const section = 'modals.main.settings.sections.quicklinks';

const updateConfig = (changes: Record<string, unknown>) => {
  setSetting('quicklinks_config', { ...getSetting('quicklinks_config'), ...changes });
  EventBus.emit('refresh', 'quicklinks');
};

function SyncSection() {
  const t = useT();
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const sync = async () => {
    setSyncing(true);
    setStatus(t(`${section}.syncing`));
    try {
      if (!getSetting('quicklinks_config').bookmarkSyncEnabled) {
        setSetting('quicklinks_config', {
          ...getSetting('quicklinks_config'),
          bookmarkSyncEnabled: true,
        });
      }

      if (
        !(await BookmarkService.checkPermissions()) &&
        !(await BookmarkService.requestPermissions())
      ) {
        setStatus(t(`${section}.permission_denied`));
        setSyncing(false);
        return;
      }

      const result = await BookmarkService.syncBookmarks();
      setStatus(
        t(`${section}.sync_success`, {
          imported: result.imported,
          updated: result.updated,
          removed: result.removed,
        }),
      );
      EventBus.emit('refresh', 'quicklinks');
    } catch (error) {
      setStatus(t(`${section}.sync_error`, { message: (error as Error).message }));
    }
    setSyncing(false);
  };

  return (
    <>
      <Row>
        <Content
          title={t(`${section}.bookmark_sync_title`)}
          subtitle={t(`${section}.bookmark_sync_subtitle`)}
        />
        <Action>
          <Checkbox
            name="quicklinks_bookmarkSyncEnabled"
            text={t(`${section}.enable_bookmark_sync`)}
            category="quicklinks"
            onChange={(value: boolean) =>
              setSetting('quicklinks_config', {
                ...getSetting('quicklinks_config'),
                bookmarkSyncEnabled: value,
              })
            }
          />
        </Action>
      </Row>
      <Row>
        <Content
          title={t(`${section}.manual_sync_title`)}
          subtitle={t(`${section}.manual_sync_subtitle`)}
        />
        <Action>
          <Button
            type="settings"
            onClick={sync}
            icon={<MdSync />}
            label={t(`${section}.sync_bookmarks_button`)}
            disabled={syncing}
          />
          {status && <p className="mt-2 text-[14px]">{status}</p>}
        </Action>
      </Row>
    </>
  );
}

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function QuickLinksOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const stored = useSetting('quicklinks');
  const links = (Array.isArray(stored) ? stored : []) as Link[];
  const enabled = useSetting('quicklinksenabled');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Link | null>(null);
  const [urlError, setUrlError] = useState('');
  const [iconError, setIconError] = useState('');

  const save = (next: Link[]) => {
    setSetting('quicklinks', next);
    EventBus.emit('refresh', 'quicklinks');
  };

  const close = () => {
    setOpen(false);
    setEditing(null);
    setUrlError('');
    setIconError('');
  };

  const deleteLink = (key: string, event: MouseEvent) => {
    event.preventDefault();
    save(links.filter((link) => link.key !== key));
    variables.stats.postEvent('feature', 'Quicklink delete');
  };

  const addLink = async (
    name: string,
    url: string,
    icon: string,
    iconType = 'auto',
    iconData: unknown = null,
  ) => {
    const full = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;

    if (!isValidUrl(full)) {
      setUrlError(t('widgets.quicklinks.url_error'));
      return;
    }

    if (iconType === 'custom_url' && icon.length > 0 && !isValidUrl(icon)) {
      setIconError(t('widgets.quicklinks.url_error'));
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
    variables.stats.postEvent('feature', 'Quicklink add');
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

  const dragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || !enabled || active.id === over.id) return;

    const from = links.findIndex((link) => link.key === active.id);
    const to = links.findIndex((link) => link.key === over.id);
    if (from === -1 || to === -1) return;

    save(arrayMove(links, from, to));
  };

  const subPage = (key: string) => (
    <Header title={t(`${section}.title`)} secondaryTitle={t(`${section}.${key}`)} />
  );

  const wrap = (children: ReactNode, zoomSetting?: string) => (
    <PreferencesWrapper
      setting="quicklinksenabled"
      category="quicklinks"
      visibilityToggle={false}
      zoomSetting={zoomSetting}
    >
      {children}
    </PreferencesWrapper>
  );

  if (currentSubSection === 'appearance') {
    const numbers = (values: string[]) => values.map((value) => ({ value, text: value }));

    return (
      <>
        {subPage('appearance_title')}
        {wrap(
          <>
            <Row>
              <Content
                title={t(`${section}.styling`)}
                subtitle={t(`${section}.styling_description`)}
              />
              <Action>
                <Dropdown
                  label={t(`${section}.style`)}
                  name="quickLinksStyle"
                  category="quicklinks"
                  items={[
                    { value: 'card', text: t(`${section}.layout_card`) },
                    { value: 'icon', text: t(`${section}.options.icon`) },
                    { value: 'text_only', text: t(`${section}.options.text_only`) },
                    { value: 'metro', text: t(`${section}.options.metro`) },
                  ]}
                />
              </Action>
            </Row>
            <Row>
              <Content
                title={t(`${section}.layout`)}
                subtitle={t(`${section}.layout_description`)}
              />
              <Action>
                <Dropdown
                  label={t(`${section}.layout_mode`)}
                  name="quicklinks_layoutMode"
                  category="quicklinks"
                  onChange={(value: string) => updateConfig({ layoutMode: value })}
                  items={[
                    { value: 'flex', text: t(`${section}.layout_flex`) },
                    { value: 'grid', text: t(`${section}.layout_grid`) },
                    { value: 'compact', text: t(`${section}.layout_compact`) },
                  ]}
                />
                <Dropdown
                  label={t(`${section}.grid_columns`)}
                  name="quicklinks_gridColumns"
                  category="quicklinks"
                  onChange={(value: string) => updateConfig({ gridColumns: value })}
                  items={[
                    { value: 'auto', text: t(`${section}.grid_columns_auto`) },
                    ...numbers(['2', '3', '4', '5', '6']),
                  ]}
                />
                <Dropdown
                  label={t(`${section}.grid_rows`)}
                  name="quicklinks_gridRows"
                  category="quicklinks"
                  onChange={(value: string) => updateConfig({ gridRows: value })}
                  items={[
                    { value: 'auto', text: t(`${section}.grid_columns_auto`) },
                    ...numbers(['2', '3', '4']),
                  ]}
                />
              </Action>
            </Row>
          </>,
          'zoomQuicklinks',
        )}
      </>
    );
  }

  if (currentSubSection === 'display') {
    return (
      <>
        {subPage('display_title')}
        {wrap(
          <Row>
            <Content
              title={t('modals.main.settings.additional_settings')}
              subtitle={t(`${section}.additional`)}
            />
            <Action>
              <Checkbox
                name="quicklinksnewtab"
                text={t(`${section}.open_new`)}
                category="quicklinks"
              />
              <Checkbox
                name="quicklinkstooltip"
                text={t(`${section}.tooltip`)}
                category="quicklinks"
              />
            </Action>
          </Row>,
        )}
      </>
    );
  }

  if (currentSubSection === 'organization') {
    return (
      <>
        {subPage('organization_title')}
        {wrap(
          <Row>
            <Content
              title={t(`${section}.grouping`)}
              subtitle={t(`${section}.grouping_description`)}
            />
            <Action>
              <Checkbox
                name="quicklinks_groupingEnabled"
                text={t(`${section}.enable_grouping`)}
                category="quicklinks"
                onChange={(value: boolean) =>
                  updateConfig({ groupingEnabled: value, showGroupHeaders: value })
                }
              />
            </Action>
          </Row>,
        )}
      </>
    );
  }

  if (currentSubSection === 'sync') {
    return (
      <>
        {subPage('bookmark_sync_section_title')}
        {wrap(<SyncSection />)}
      </>
    );
  }

  const addButton = (disabled: boolean) => (
    <Button
      type="settings"
      onClick={() => setOpen(true)}
      icon={<MdAddLink />}
      label={t(`${section}.add_link`)}
      disabled={disabled}
    />
  );

  return (
    <>
      <Header
        title={t(`${section}.title`)}
        setting="quicklinksenabled"
        category="quicklinks"
        element=".quicklinks-container"
        visibilityToggle
      />
      <PreferencesWrapper setting="quicklinksenabled" category="quicklinks" visibilityToggle>
        {(
          [
            ['appearance', 'appearance', <MdOutlineStyle key="icon" />],
            ['display', 'display', <MdOutlineVisibility key="icon" />],
            ['organization', 'organization', <MdOutlineFolderOpen key="icon" />],
            ['sync', 'bookmark_sync_section', <MdSync key="icon" />],
          ] as const
        ).map(([page, key, icon]) => (
          <Section
            key={page}
            title={t(`${section}.${key}_title`)}
            subtitle={t(`${section}.${key}_subtitle`)}
            icon={icon}
            onClick={() => onSubSectionChange(page, sectionName)}
          />
        ))}
      </PreferencesWrapper>
      {wrap(
        <>
          <Row final>
            <Content title={t(`${section}.title`)} />
            <Action>{addButton(!enabled)}</Action>
          </Row>
          {links.length === 0 && (
            <div className="photosEmpty">
              <div className="emptyNewMessage">
                <MdLinkOff />
                <span className="title">{t(`${section}.no_quicklinks`)}</span>
                <span className="subtitle">
                  {t('modals.main.settings.sections.message.add_some')}
                </span>
                {addButton(false)}
              </div>
            </div>
          )}
        </>,
      )}
      {wrap(
        <div className="flex flex-col gap-2 pb-[50px]">
          <SortableList
            links={links}
            enabled={enabled}
            onDragEnd={dragEnd}
            onEdit={(link) => {
              setEditing(link);
              setOpen(true);
            }}
            onDelete={deleteLink}
          />
        </div>,
      )}
      <Modal
        closeTimeoutMS={100}
        onRequestClose={close}
        isOpen={open}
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

export default QuickLinksOptions;
