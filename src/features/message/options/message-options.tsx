import { IconButton } from '@mue/ui/button';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useRef } from 'react';
import { flushSync } from 'react-dom';

import { Textarea } from '@/components/settings/controls/textarea';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function Messages() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const saved = useSetting('message.messages');

  const list = useRef<HTMLDivElement>(null);

  const messages = saved.length > 0 ? saved : [''];
  const title = t('message.settings.title');

  const save = (next: string[]) => setSetting('message.messages', next);

  const focus = (index: number) => {
    list.current?.querySelectorAll('textarea')[index]?.focus();
  };

  const edit = (index: number, text: string) => {
    save(messages.map((message, position) => (position === index ? text : message)));
  };

  const add = () => {
    const blank = messages.findIndex((message) => !message.trim());

    if (blank === -1) {
      flushSync(() => save([...messages, '']));
    }

    focus(blank === -1 ? messages.length : blank);
  };

  const remove = (index: number) => {
    flushSync(() => save(messages.filter((_, position) => position !== index)));
    focus(Math.min(index, messages.length - 2));
  };

  return (
    <div ref={list} className="flex flex-col gap-2 p-3">
      {messages.map((message, index) => (
        <div key={index} className="relative flex">
          <Textarea
            value={message}
            aria-label={title}
            placeholder={t('message.settings.about')}
            onChange={(event) => edit(index, event.target.value)}
            className={messages.length > 1 ? 'pe-10' : undefined}
          />

          {messages.length > 1 && (
            <IconButton
              variant="ghost"
              size="sm"
              label={t('common.actions.remove')}
              onClick={() => remove(index)}
              className="absolute end-0.5 top-0.5"
            >
              <Trash2Icon />
            </IconButton>
          )}
        </div>
      ))}

      <div className="flex">
        <Button onClick={add} icon={<PlusIcon />} label={t('message.settings.add')} />
      </div>
    </div>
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
