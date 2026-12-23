import { MessageSquareTextIcon, PlusIcon, Trash2Icon } from 'lucide-react';

import { Textarea } from '@/components/settings/controls/textarea';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { showReminder } from '@/lib/ui';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function MessageOptions() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const messages = useSetting('message.messages');

  const save = (next: string[]) => setSetting('message.messages', next);
  const add = () => save([...messages, '']);

  const edit = (index: number, text: string) => {
    save(messages.map((message, position) => (position === index ? text : message)));
    showReminder();
  };

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="message.enabled">
        <Group>
          <ZoomRow name="message.zoom" />
        </Group>

        <Group
          title={t('message.settings.messages')}
          action={<Button onClick={add} icon={<PlusIcon />} label={t('message.settings.add')} />}
        >
          {messages.length === 0 ? (
            <EmptyState
              icon={<MessageSquareTextIcon />}
              title={t('message.settings.empty.title')}
              description={t('message.settings.empty.description')}
            />
          ) : (
            messages.map((message, index) => (
              <div key={index} className="flex items-start gap-2 p-3">
                <Textarea
                  value={message}
                  aria-label={t('message.settings.content')}
                  placeholder={t('message.settings.content')}
                  onChange={(event) => edit(index, event.target.value)}
                  className="min-w-0 flex-1"
                />

                <Button
                  type="icon"
                  onClick={() => save(messages.filter((_, position) => position !== index))}
                  icon={<Trash2Icon />}
                  tooltipTitle={t('common.actions.remove')}
                />
              </div>
            ))
          )}
        </Group>
      </PreferencesWrapper>
    </>
  );
}
