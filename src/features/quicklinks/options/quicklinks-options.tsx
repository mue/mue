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
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting, type PathOf } from '@/lib/settings';
import { getTitleFromUrl } from '@/utils/get-title-from-url';
import { isValidUrl } from '@/utils/is-valid-url';
import { BookmarkService } from '@/features/quicklinks/api/bookmark-service';
import { SortableList, type Link } from '@/features/quicklinks/options/components/sortable-list';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

function SyncSection() {
  const t = useT();
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const sync = async () => {
    setSyncing(true);
    setStatus(t('quicklinks.settings.bookmark_sync.syncing'));
    try {
      setSetting('quicklinks.bookmarkSync.enabled', true);

      if (
        !(await BookmarkService.checkPermissions()) &&
        !(await BookmarkService.requestPermissions())
      ) {
        setStatus(t('quicklinks.settings.bookmark_sync.permission_denied'));
        setSyncing(false);
        return;
      }

      const result = await BookmarkService.syncBookmarks();
      setStatus(
        t('quicklinks.settings.bookmark_sync.success', {
          imported: result.imported,
          updated: result.updated,
          removed: result.removed,
        }),
      );
    } catch (error) {
      setStatus(
        t('quicklinks.settings.bookmark_sync.error', {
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
          title={t('quicklinks.settings.bookmark_sync.automatic.title')}
          subtitle={t('quicklinks.settings.bookmark_sync.automatic.description')}
        />
        <Action>
          <Checkbox
            name="quicklinks.bookmarkSync.enabled"
            text={t('quicklinks.settings.bookmark_sync.enable')}
          />
        </Action>
      </Row>
      <Row>
        <Content
          title={t('quicklinks.settings.bookmark_sync.manual.title')}
          subtitle={t('quicklinks.settings.bookmark_sync.manual.description')}
        />
        <Action>
          <Button
            type="settings"
            onClick={sync}
            icon={<MdSync />}
            label={t('quicklinks.settings.bookmark_sync.button')}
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

  const deleteLink = (key: string, event: MouseEvent) => {
    event.preventDefault();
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
    const full = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;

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

  const dragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || !enabled || active.id === over.id) return;

    const from = links.findIndex((link) => link.key === active.id);
    const to = links.findIndex((link) => link.key === over.id);
    if (from === -1 || to === -1) return;

    save(arrayMove(links, from, to));
  };

  const subPage = (key: 'appearance' | 'display' | 'organisation' | 'bookmark_sync') => (
    <Header
      title={t('quicklinks.settings.title')}
      secondaryTitle={t(`quicklinks.settings.${key}.title`)}
    />
  );

  const wrap = (children: ReactNode, zoomSetting?: PathOf<number>) => (
    <PreferencesWrapper
      setting="quicklinks.enabled"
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
        {subPage('appearance')}
        {wrap(
          <>
            <Row>
              <Content
                title={t('quicklinks.settings.styling.title')}
                subtitle={t('quicklinks.settings.styling.description')}
              />
              <Action>
                <Dropdown
                  label={t('quicklinks.settings.style.title')}
                  name="quicklinks.style"
                  items={[
                    {
                      value: 'card',
                      text: t('quicklinks.settings.layout_mode.options.card'),
                    },
                    {
                      value: 'icon',
                      text: t('quicklinks.settings.style.options.icon'),
                    },
                    {
                      value: 'text_only',
                      text: t('quicklinks.settings.style.options.text_only'),
                    },
                    {
                      value: 'metro',
                      text: t('quicklinks.settings.style.options.metro'),
                    },
                  ]}
                />
              </Action>
            </Row>
            <Row>
              <Content
                title={t('quicklinks.settings.layout.title')}
                subtitle={t('quicklinks.settings.layout.description')}
              />
              <Action>
                <Dropdown
                  label={t('quicklinks.settings.layout_mode.title')}
                  name="quicklinks.layout"
                  items={[
                    {
                      value: 'flex',
                      text: t('quicklinks.settings.layout_mode.options.flex'),
                    },
                    {
                      value: 'grid',
                      text: t('quicklinks.settings.layout_mode.options.grid'),
                    },
                    {
                      value: 'compact',
                      text: t('quicklinks.settings.layout_mode.options.compact'),
                    },
                  ]}
                />
                <Dropdown
                  label={t('quicklinks.settings.grid.columns')}
                  name="quicklinks.gridColumns"
                  items={[
                    {
                      value: 'auto',
                      text: t('quicklinks.settings.grid.auto'),
                    },
                    ...numbers(['2', '3', '4', '5', '6']),
                  ]}
                />
                <Dropdown
                  label={t('quicklinks.settings.grid.rows')}
                  name="quicklinks.gridRows"
                  items={[
                    {
                      value: 'auto',
                      text: t('quicklinks.settings.grid.auto'),
                    },
                    ...numbers(['2', '3', '4']),
                  ]}
                />
              </Action>
            </Row>
          </>,
          'quicklinks.zoom',
        )}
      </>
    );
  }

  if (currentSubSection === 'display') {
    return (
      <>
        {subPage('display')}
        {wrap(
          <Row>
            <Content
              title={t('settings.controls.additional_settings')}
              subtitle={t('quicklinks.settings.description')}
            />
            <Action>
              <Checkbox name="quicklinks.newTab" text={t('quicklinks.settings.open_new')} />
              <Checkbox name="quicklinks.tooltip" text={t('quicklinks.settings.tooltip')} />
            </Action>
          </Row>,
        )}
      </>
    );
  }

  if (currentSubSection === 'organisation') {
    return (
      <>
        {subPage('organisation')}
        {wrap(
          <Row>
            <Content
              title={t('quicklinks.settings.grouping.title')}
              subtitle={t('quicklinks.settings.grouping.description')}
            />
            <Action>
              <Checkbox
                name="quicklinks.grouping.enabled"
                text={t('quicklinks.settings.grouping.enable')}
                onChange={(value: boolean) => setSetting('quicklinks.grouping.showHeaders', value)}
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
        {subPage('bookmark_sync')}
        {wrap(<SyncSection />)}
      </>
    );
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
            <div className="grid h-[400px] place-items-center [&_button]:px-5">
              <div className={emptyNewMessage}>
                <MdLinkOff />
                <span className={titleStyle}>{t('quicklinks.settings.empty')}</span>
                <span className={subtitleStyle}>{t('message.settings.empty.description')}</span>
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
