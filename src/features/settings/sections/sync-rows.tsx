import { CloudOffIcon } from 'lucide-react';
import { useStore } from 'zustand';

import { Row, SwitchRow } from '@/components/settings/row';
import { useT, type TranslationKey } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { syncState } from '@/lib/settings/sync/state';

import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';

const TITLES: Record<string, TranslationKey> = {
  'app.customCss': 'settings.advanced.custom_css.title',
  'background.exclude': 'background.settings.hidden.title',
  background: 'background.settings.title',
  keybinds: 'settings.keybinds.title',
  widgets: 'widgets.settings.title',
};

const titleOf = (key: string): TranslationKey => {
  const section = key.split('.')[0]!;

  return (
    TITLES[key] ??
    TITLES[section] ??
    WIDGETS[section as WidgetType]?.title ??
    'settings.groups.general'
  );
};

export function SyncRows() {
  const t = useT();
  const on = useSetting('app.sync');
  const unsent = useStore(syncState, (state) => state.unsent);

  const tooBig = Object.keys(unsent).filter((key) => unsent[key] === 'size');
  const names = [...new Set(tooBig.map((key) => t(titleOf(key))))];
  const waiting = Object.values(unsent).includes('waiting');

  return (
    <>
      <SwitchRow
        name="app.sync"
        title={t('settings.advanced.sync.title')}
        description={t('settings.advanced.sync.description')}
      />

      {on && names.length > 0 && (
        <Row
          icon={<CloudOffIcon />}
          title={t('settings.advanced.sync.too_big.title', { items: names.join(', ') })}
          description={t('settings.advanced.sync.too_big.description')}
        />
      )}

      {on && waiting && (
        <Row
          icon={<CloudOffIcon />}
          title={t('settings.advanced.sync.waiting.title')}
          description={t('settings.advanced.sync.waiting.description')}
        />
      )}
    </>
  );
}
