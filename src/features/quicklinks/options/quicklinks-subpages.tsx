import { RefreshCwIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { BookmarkService } from '@/features/quicklinks/api/bookmark-service';
import { syncBookmarks } from '@/features/quicklinks/api/bookmark-sync';

type SubPageProps = {
  section: 'appearance' | 'display' | 'organisation' | 'bookmark_sync';
  children: ReactNode;
};

function SubPage({ section, children }: SubPageProps) {
  const t = useT();

  return (
    <>
      <Header title={t(`quicklinks.settings.${section}.title`)} />
      <PreferencesWrapper setting="quicklinks.enabled">{children}</PreferencesWrapper>
    </>
  );
}

function SyncSection() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const enabled = useSetting('quicklinks.syncBookmarks');

  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    void BookmarkService.checkPermissions().then((allowed) => {
      if (!allowed) {
        setStatus((current) => current || t('quicklinks.settings.bookmark_sync.permission_needed'));
      }
    });
  }, [enabled, t]);

  const sync = async () => {
    setSyncing(true);
    setStatus(t('quicklinks.settings.bookmark_sync.syncing'));

    try {
      if (!(await BookmarkService.requestPermissions())) {
        setSetting('quicklinks.syncBookmarks', enabled);
        setStatus(t('quicklinks.settings.bookmark_sync.permission_denied'));
        setSyncing(false);
        return;
      }

      setSetting('quicklinks.syncBookmarks', true);
      const result = await syncBookmarks(scope ?? 'quicklinks');

      setStatus(t('quicklinks.settings.bookmark_sync.success', result));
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
    <Group>
      <SwitchRow
        name="quicklinks.syncBookmarks"
        title={t('quicklinks.settings.bookmark_sync.automatic.title')}
        description={t('quicklinks.settings.bookmark_sync.automatic.description')}
        onChange={(next: boolean) => (next ? void sync() : setStatus(''))}
      />

      <Row
        title={t('quicklinks.settings.bookmark_sync.manual.title')}
        description={
          <span role="status">
            {status || t('quicklinks.settings.bookmark_sync.manual.description')}
          </span>
        }
      >
        <Button
          onClick={sync}
          icon={<RefreshCwIcon />}
          label={t('quicklinks.settings.bookmark_sync.button')}
          disabled={syncing}
        />
      </Row>
    </Group>
  );
}

function AppearancePage() {
  const t = useT();
  const grid = useSetting('quicklinks.layout') === 'grid';

  const numbers = (values: string[]) => [
    { value: 'auto', text: t('quicklinks.settings.grid.auto') },
    ...values.map((value) => ({ value, text: value })),
  ];

  const style = t('quicklinks.settings.style.title');
  const layout = t('quicklinks.settings.layout_mode.title');
  const columns = t('quicklinks.settings.grid.columns');
  const rows = t('quicklinks.settings.grid.rows');

  return (
    <SubPage section="appearance">
      <Group>
        <Row title={style} description={t('quicklinks.settings.styling.description')}>
          <Dropdown
            label={style}
            name="quicklinks.style"
            items={[
              { value: 'card', text: t('quicklinks.settings.layout_mode.options.card') },
              { value: 'icon', text: t('quicklinks.settings.style.options.icon') },
              { value: 'text_only', text: t('quicklinks.settings.style.options.text_only') },
              { value: 'metro', text: t('quicklinks.settings.style.options.metro') },
              { value: 'tile', text: t('quicklinks.settings.style.options.tile') },
              { value: 'hexagon', text: t('quicklinks.settings.style.options.hexagon') },
            ]}
          />
        </Row>

        <ZoomRow name="quicklinks.zoom" />
      </Group>

      <Group title={t('quicklinks.settings.layout.title')}>
        <Row title={layout}>
          <Segmented
            label={layout}
            name="quicklinks.layout"
            options={(['flex', 'grid', 'compact'] as const).map((value) => ({
              value,
              label: t(`quicklinks.settings.layout_mode.options.${value}`),
            }))}
          />
        </Row>

        {grid && (
          <>
            <Row title={columns}>
              <Dropdown
                label={columns}
                name="quicklinks.gridColumns"
                items={numbers(['2', '3', '4', '5', '6'])}
              />
            </Row>

            <Row title={rows}>
              <Dropdown label={rows} name="quicklinks.gridRows" items={numbers(['2', '3', '4'])} />
            </Row>
          </>
        )}
      </Group>
    </SubPage>
  );
}

function DisplayPage() {
  const t = useT();

  return (
    <SubPage section="display">
      <Group>
        <SwitchRow name="quicklinks.newTab" title={t('quicklinks.settings.open_new')} />
        <SwitchRow name="quicklinks.tooltip" title={t('quicklinks.settings.tooltip')} />
      </Group>
    </SubPage>
  );
}

function OrganisationPage() {
  const t = useT();
  const grouped = useSetting('quicklinks.grouped');
  const title = t('quicklinks.settings.group_style.title');

  return (
    <SubPage section="organisation">
      <Group>
        <SwitchRow
          name="quicklinks.grouped"
          title={t('quicklinks.settings.grouping.title')}
          description={t('quicklinks.settings.grouping.description')}
        />

        {grouped && (
          <Row title={title}>
            <Segmented
              name="quicklinks.groupStyle"
              label={title}
              options={(['headings', 'folders'] as const).map((value) => ({
                value,
                label: t(`quicklinks.settings.group_style.options.${value}`),
              }))}
            />
          </Row>
        )}
      </Group>
    </SubPage>
  );
}

function SyncPage() {
  return (
    <SubPage section="bookmark_sync">
      <SyncSection />
    </SubPage>
  );
}

export const subPages = {
  appearance: AppearancePage,
  display: DisplayPage,
  organisation: OrganisationPage,
  sync: SyncPage,
};
