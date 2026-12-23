import { RefreshCwIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSettingActions, useWidgetScope, type PathOf } from '@/lib/settings';

import { BookmarkService } from '@/features/quicklinks/api/bookmark-service';

type SubPageProps = {
  section: 'appearance' | 'display' | 'organisation' | 'bookmark_sync';
  zoomSetting?: PathOf<number>;
  children: ReactNode;
};

function SubPage({ section, zoomSetting, children }: SubPageProps) {
  const t = useT();

  return (
    <>
      <Header
        title={t('quicklinks.settings.title')}
        secondaryTitle={t(`quicklinks.settings.${section}.title`)}
      />

      <PreferencesWrapper
        setting="quicklinks.enabled"
        visibilityToggle={false}
        zoomSetting={zoomSetting}
      >
        {children}
      </PreferencesWrapper>
    </>
  );
}

function SyncSection() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();

  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const sync = async () => {
    setSyncing(true);
    setStatus(t('quicklinks.settings.bookmark_sync.syncing'));

    try {
      if (!(await BookmarkService.requestPermissions())) {
        setStatus(t('quicklinks.settings.bookmark_sync.permission_denied'));
        setSyncing(false);
        return;
      }

      setSetting('quicklinks.bookmarkSync.enabled', true);
      const result = await BookmarkService.syncBookmarks(scope);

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
            icon={<RefreshCwIcon />}
            label={t('quicklinks.settings.bookmark_sync.button')}
            disabled={syncing}
          />

          {status && <p className="mt-2 text-[14px]">{status}</p>}
        </Action>
      </Row>
    </>
  );
}

function AppearancePage() {
  const t = useT();
  const numbers = (values: string[]) => values.map((value) => ({ value, text: value }));

  return (
    <SubPage section="appearance" zoomSetting="quicklinks.zoom">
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
      </>
    </SubPage>
  );
}

function DisplayPage() {
  const t = useT();

  return (
    <SubPage section="display">
      <Row>
        <Content
          title={t('settings.controls.additional_settings')}
          subtitle={t('quicklinks.settings.description')}
        />

        <Action>
          <Checkbox name="quicklinks.newTab" text={t('quicklinks.settings.open_new')} />
          <Checkbox name="quicklinks.tooltip" text={t('quicklinks.settings.tooltip')} />
        </Action>
      </Row>
    </SubPage>
  );
}

function OrganisationPage() {
  const t = useT();
  const { setSetting } = useSettingActions();

  return (
    <SubPage section="organisation">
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
      </Row>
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
