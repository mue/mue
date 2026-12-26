import { RefreshCwIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { BookmarkService } from '@/features/quicklinks/api/browser/bookmark-service';
import { syncBookmarks } from '@/features/quicklinks/api/browser/bookmark-sync';

function SyncSection() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const enabled = useSetting('quicklinks.syncBookmarks');

  const [allowed, setAllowed] = useState(true);
  const [refused, setRefused] = useState(false);
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    void BookmarkService.checkPermissions().then(setAllowed);
  }, []);

  const ask = async () => {
    const given = await BookmarkService.requestPermissions();

    setAllowed(given);
    setRefused(!given);
    return given;
  };

  const sync = async () => {
    if (!(await ask())) {
      return;
    }

    setSyncing(true);
    setStatus(t('quicklinks.settings.bookmark_sync.syncing'));

    try {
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

  const setAutomatic = async (on: boolean) => {
    if (on && !(await ask())) {
      return;
    }

    setSetting('quicklinks.syncBookmarks', on);

    if (on) {
      await sync();
    }
  };

  const automatic = t('quicklinks.settings.bookmark_sync.automatic.title');

  return (
    <Group>
      <Row
        title={automatic}
        description={
          refused && (
            <span role="status">{t('quicklinks.settings.bookmark_sync.permission_denied')}</span>
          )
        }
      >
        <Switch
          checked={enabled && allowed}
          aria-label={automatic}
          onChange={(on) => void setAutomatic(on)}
        />
      </Row>

      <Row
        title={t('quicklinks.settings.bookmark_sync.manual.title')}
        description={
          <span role="status">
            {status || t('quicklinks.settings.bookmark_sync.manual.description')}
          </span>
        }
      >
        <Button
          onClick={() => void sync()}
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
