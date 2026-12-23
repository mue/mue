import { CircleXIcon, MessageSquareTextIcon, PlusIcon } from 'lucide-react';

import { Textarea } from '@/components/settings/controls/textarea';
import { Header } from '@/components/settings/header';
import { ListCard } from '@/components/settings/list-card';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { showReminder } from '@/lib/ui';

export function MessageOptions() {
  const t = useT();
  const messages = useSetting('message.messages');

  const add = () => setSetting('message.messages', [...messages, '']);
  const remove = (index: number) => {
    return setSetting(
      'message.messages',
      messages.filter((_, position) => position !== index),
    );
  };

  const edit = (index: number, text: string) => {
    setSetting(
      'message.messages',
      messages.map((message, position) => (position === index ? text : message)),
    );

    showReminder();
  };

  const addButton = (
    <Button type="settings" onClick={add} icon={<PlusIcon />} label={t('message.settings.add')} />
  );

  return (
    <>
      <Header
        title={t('message.settings.title')}
        setting="message.enabled"
        element=".message"
        visibilityToggle
      />

      <PreferencesWrapper setting="message.enabled" zoomSetting="message.zoom" visibilityToggle>
        <Row final>
          <Content title={t('message.settings.messages')} />
          <Action>{addButton}</Action>
        </Row>

        <div className="flex flex-col gap-2 pb-[50px]">
          {messages.map((message, index) => (
            <ListCard
              key={index}
              icon={<MessageSquareTextIcon />}
              label={t('message.settings.title')}
              action={
                <Button
                  type="settings"
                  onClick={() => remove(index)}
                  icon={<CircleXIcon />}
                  label={t('common.actions.remove')}
                />
              }
            >
              <Textarea
                value={message}
                placeholder={t('message.settings.content')}
                onChange={(event) => edit(index, event.target.value)}
                minRows={2}
                className="w-auto"
              />
            </ListCard>
          ))}
        </div>

        {messages.length === 0 && (
          <EmptyState
            icon={<MessageSquareTextIcon />}
            title={t('message.settings.empty.title')}
            description={t('message.settings.empty.description')}
          >
            {addButton}
          </EmptyState>
        )}
      </PreferencesWrapper>
    </>
  );
}
