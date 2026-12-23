import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useState, type MouseEvent, type ReactNode } from 'react';
import {
  MdAddLink,
  MdLinkOff,
  MdOutlineFolderOpen,
  MdOutlineStyle,
  MdOutlineVisibility,
  MdSync,
} from 'react-icons/md';
import Modal from 'react-modal';
import { Button } from '@/components/ui/button';
import { AddModal } from '@/components/modals/add-modal';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Section } from '@/components/settings/section';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n';
import { getSetting, setSetting, useSetting } from '@/lib/settings';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';
import { BookmarkService } from '@/features/quicklinks/api/bookmark-service';
import { SortableList, type Link } from '@/features/quicklinks/options/components/sortable-list';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

const updateConfig = (changes: Record<string, unknown>) => {
  setSetting('quicklinks_config', { ...getSetting('quicklinks_config'), ...changes });
};

function SyncSection() {
  const t = useT();
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const sync = async () => {
    setSyncing(true);
    setStatus(t('modals.main.settings.sections.quicklinks.syncing'));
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
        setStatus(t('modals.main.settings.sections.quicklinks.permission_denied'));
        setSyncing(false);
        return;
      }

      const result = await BookmarkService.syncBookmarks();
      setStatus(
        t('modals.main.settings.sections.quicklinks.sync_success', {
          imported: result.imported,
          updated: result.updated,
          removed: result.removed,
        }),
      );
    } catch (error) {
      setStatus(
        t('modals.main.settings.sections.quicklinks.sync_error', {
          message: (error as Error).message,
        }),
      );
    }
    setSyncing(false);
  };

  return (
    <>
      <Row>
        <Content
          title={t('modals.main.settings.sections.quicklinks.bookmark_sync_title')}
          subtitle={t('modals.main.settings.sections.quicklinks.bookmark_sync_subtitle')}
        />
        <Action>
          <Checkbox
            name="quicklinks_bookmarkSyncEnabled"
            text={t('modals.main.settings.sections.quicklinks.enable_bookmark_sync')}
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
          title={t('modals.main.settings.sections.quicklinks.manual_sync_title')}
          subtitle={t('modals.main.settings.sections.quicklinks.manual_sync_subtitle')}
        />
        <Action>
          <Button
            type="settings"
            onClick={sync}
            icon={<MdSync />}
            label={t('modals.main.settings.sections.quicklinks.sync_bookmarks_button')}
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

  const subPage = (
    key:
      | 'appearance_title'
      | 'display_title'
      | 'organization_title'
      | 'bookmark_sync_section_title',
  ) => (
    <Header
      title={t('modals.main.settings.sections.quicklinks.title')}
      secondaryTitle={t(`modals.main.settings.sections.quicklinks.${key}`)}
    />
  );

  const wrap = (children: ReactNode, zoomSetting?: string) => (
    <PreferencesWrapper
      setting="quicklinksenabled"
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
                title={t('modals.main.settings.sections.quicklinks.styling')}
                subtitle={t('modals.main.settings.sections.quicklinks.styling_description')}
              />
              <Action>
                <Dropdown
                  label={t('modals.main.settings.sections.quicklinks.style')}
                  name="quickLinksStyle"
                  items={[
                    {
                      value: 'card',
                      text: t('modals.main.settings.sections.quicklinks.layout_card'),
                    },
                    {
                      value: 'icon',
                      text: t('modals.main.settings.sections.quicklinks.options.icon'),
                    },
                    {
                      value: 'text_only',
                      text: t('modals.main.settings.sections.quicklinks.options.text_only'),
                    },
                    {
                      value: 'metro',
                      text: t('modals.main.settings.sections.quicklinks.options.metro'),
                    },
                  ]}
                />
              </Action>
            </Row>
            <Row>
              <Content
                title={t('modals.main.settings.sections.quicklinks.layout')}
                subtitle={t('modals.main.settings.sections.quicklinks.layout_description')}
              />
              <Action>
                <Dropdown
                  label={t('modals.main.settings.sections.quicklinks.layout_mode')}
                  name="quicklinks_layoutMode"
                  onChange={(value: string) => updateConfig({ layoutMode: value })}
                  items={[
                    {
                      value: 'flex',
                      text: t('modals.main.settings.sections.quicklinks.layout_flex'),
                    },
                    {
                      value: 'grid',
                      text: t('modals.main.settings.sections.quicklinks.layout_grid'),
                    },
                    {
                      value: 'compact',
                      text: t('modals.main.settings.sections.quicklinks.layout_compact'),
                    },
                  ]}
                />
                <Dropdown
                  label={t('modals.main.settings.sections.quicklinks.grid_columns')}
                  name="quicklinks_gridColumns"
                  onChange={(value: string) => updateConfig({ gridColumns: value })}
                  items={[
                    {
                      value: 'auto',
                      text: t('modals.main.settings.sections.quicklinks.grid_columns_auto'),
                    },
                    ...numbers(['2', '3', '4', '5', '6']),
                  ]}
                />
                <Dropdown
                  label={t('modals.main.settings.sections.quicklinks.grid_rows')}
                  name="quicklinks_gridRows"
                  onChange={(value: string) => updateConfig({ gridRows: value })}
                  items={[
                    {
                      value: 'auto',
                      text: t('modals.main.settings.sections.quicklinks.grid_columns_auto'),
                    },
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
              subtitle={t('modals.main.settings.sections.quicklinks.additional')}
            />
            <Action>
              <Checkbox
                name="quicklinksnewtab"
                text={t('modals.main.settings.sections.quicklinks.open_new')}
              />
              <Checkbox
                name="quicklinkstooltip"
                text={t('modals.main.settings.sections.quicklinks.tooltip')}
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
              title={t('modals.main.settings.sections.quicklinks.grouping')}
              subtitle={t('modals.main.settings.sections.quicklinks.grouping_description')}
            />
            <Action>
              <Checkbox
                name="quicklinks_groupingEnabled"
                text={t('modals.main.settings.sections.quicklinks.enable_grouping')}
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
      label={t('modals.main.settings.sections.quicklinks.add_link')}
      disabled={disabled}
    />
  );

  return (
    <>
      <Header
        title={t('modals.main.settings.sections.quicklinks.title')}
        setting="quicklinksenabled"
        element=".quicklinks-container"
        visibilityToggle
      />
      <PreferencesWrapper setting="quicklinksenabled" visibilityToggle>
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
            title={t(`modals.main.settings.sections.quicklinks.${key}_title`)}
            subtitle={t(`modals.main.settings.sections.quicklinks.${key}_subtitle`)}
            icon={icon}
            onClick={() => onSubSectionChange(page, sectionName)}
          />
        ))}
      </PreferencesWrapper>
      {wrap(
        <>
          <Row final>
            <Content title={t('modals.main.settings.sections.quicklinks.title')} />
            <Action>{addButton(!enabled)}</Action>
          </Row>
          {links.length === 0 && (
            <div className="grid h-[400px] place-items-center [&_button]:px-5">
              <div className={emptyNewMessage}>
                <MdLinkOff />
                <span className={titleStyle}>
                  {t('modals.main.settings.sections.quicklinks.no_quicklinks')}
                </span>
                <span className={subtitleStyle}>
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
