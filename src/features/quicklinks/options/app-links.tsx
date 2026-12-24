import { LayoutGridIcon, Trash2Icon } from 'lucide-react';
import { useStore } from 'zustand';

import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetting, settingsStore, useSetting, useSettingActions } from '@/lib/settings';

export function AppLinks() {
  const t = useT();
  const saved = useStore(settingsStore, (state) => state.quicklinks.appLinks);
  const links = useSetting('quicklinks.links');
  const actions = useSettingActions();

  const clear = () => setSetting('quicklinks.appLinks', []);

  const add = () => {
    actions.setSetting('quicklinks.links', [...links, ...saved]);
    clear();
  };

  if (!saved.length) {
    return null;
  }

  return (
    <Group>
      <Row
        icon={<LayoutGridIcon />}
        title={t('quicklinks.settings.app_links.title')}
        description={t('quicklinks.settings.app_links.description', { count: saved.length })}
      >
        <Button onClick={add} label={t('common.actions.add')} />

        <Button
          type="icon"
          onClick={clear}
          icon={<Trash2Icon />}
          tooltipTitle={t('common.actions.remove')}
        />
      </Row>
    </Group>
  );
}
