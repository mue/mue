import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { KeybindRow } from '@/features/keybinds/keybind-row';
import { KEYBIND_GROUPS } from '@/features/keybinds/settings';

export function KeybindOptions() {
  const t = useT();

  return (
    <>
      <Header title={t('settings.keybinds.title')} />

      <Group>
        <SwitchRow
          name="keybinds.enabled"
          title={t('settings.keybinds.enabled.title')}
          description={t('settings.keybinds.enabled.description')}
        />
      </Group>

      <PreferencesWrapper setting="keybinds.enabled">
        {KEYBIND_GROUPS.map(({ title, actions }, index) => (
          <Group key={title} title={t(title)}>
            {index === 0 && (
              <SwitchRow
                name="keybinds.quickLinks"
                title={t('settings.keybinds.quick_links.title')}
                description={t('settings.keybinds.quick_links.description')}
              />
            )}

            {actions.map((action) => (
              <KeybindRow key={action} action={action} />
            ))}
          </Group>
        ))}
      </PreferencesWrapper>
    </>
  );
}
