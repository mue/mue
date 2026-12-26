import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { TextCell, TextRow } from '@/components/settings/text-rows';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useRows } from '@/hooks/use-rows';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

const isBlank = (message: string) => !message.trim();

export function Messages() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const saved = useSetting('message.messages');

  const { list, rows, focus, edit, remove, isLast } = useRows({
    saved,
    read: () => getSetting('message.messages', scope),
    blank: '',
    isBlank,
    save: (next) => setSetting('message.messages', next),
  });

  return (
    <ul ref={list} className="m-0 list-none divide-y divide-border p-0">
      {rows.map((message, index) => (
        <TextRow
          key={index}
          last={isLast(index)}
          onRemove={() => remove(index, t('message.settings.removed'))}
        >
          <TextCell
            value={message}
            aria-label={t('message.settings.title')}
            placeholder={t('message.settings.about')}
            onChange={(event) => edit(index, event.target.value)}
            onEnter={() => focus(index + 1)}
          />
        </TextRow>
      ))}
    </ul>
  );
}

export function MessageOptions() {
  const t = useT();

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="message.enabled">
        <Group title={t('message.settings.messages')}>
          <Messages />
        </Group>

        <Group>
          <ZoomRow name="message.zoom" />
        </Group>

        <WidgetAppearance widget="message" />
      </PreferencesWrapper>
    </>
  );
}
