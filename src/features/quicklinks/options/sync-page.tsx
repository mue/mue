import { RefreshCwIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { BookmarkService } from '@/features/quicklinks/api/bookmark-service';
import { syncBookmarks } from '@/features/quicklinks/api/bookmark-sync';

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

export function SyncPage() {
  const t = useT();

  return (
    <>
      <Header title={t('quicklinks.settings.bookmark_sync.title')} />

      <PreferencesWrapper setting="quicklinks.enabled">
        <SyncSection />
      </PreferencesWrapper>
    </>
  );
}
