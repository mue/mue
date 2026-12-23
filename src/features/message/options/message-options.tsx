import { MdAdd, MdCancel, MdOutlineTextsms } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/settings/controls/textarea';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { useT } from '@/lib/i18n';
import { setRawSetting, setSetting, useSetting } from '@/lib/settings';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

const badge =
  'rounded-full bg-[linear-gradient(#fff,#ddd)] shadow-[0_0_0_1px_var(--glass-ring)] dark:bg-[linear-gradient(#0e1013,#322a2a)]';

export function MessageOptions() {
  const t = useT();
  const messages = useSetting('messages');

  const add = () => setSetting('messages', [...messages, '']);
  const remove = (index: number) =>
    setSetting(
      'messages',
      messages.filter((_, position) => position !== index),
    );
  const edit = (index: number, text: string) => {
    setSetting(
      'messages',
      messages.map((message, position) => (position === index ? text : message)),
    );
    setRawSetting('showReminder', 'true');
  };

  const addButton = (
    <Button
      type="settings"
      onClick={add}
      icon={<MdAdd />}
      label={t('modals.main.settings.sections.message.add')}
    />
  );

  return (
    <>
      <Header
        title={t('modals.main.settings.sections.message.title')}
        setting="message"
        element=".message"
        visibilityToggle
      />
      <PreferencesWrapper setting="message" zoomSetting="zoomMessage" visibilityToggle>
        <Row final>
          <Content title={t('modals.main.settings.sections.message.messages')} />
          <Action>{addButton}</Action>
        </Row>
        <div className="flex flex-col gap-2 pb-[50px]">
          {messages.map((message, index) => (
            <div
              key={index}
              className="flex flex-row items-center justify-between gap-3 rounded-[12px] border border-solid border-white/3 bg-modal p-2.5 shadow-[0_0_0_1px_var(--modal-active)]"
            >
              <div className="flex grow flex-row items-center gap-[25px]">
                <div className={`flex p-[15px] text-[25px] ${badge}`}>
                  <MdOutlineTextsms />
                </div>
                <div className="flex grow-3 flex-col">
                  <span className="text-[13px] text-glass-muted">
                    {t('modals.main.settings.sections.message.title')}
                  </span>
                  <Textarea
                    value={message}
                    placeholder={t('modals.main.settings.sections.message.content')}
                    onChange={(event) => edit(index, event.target.value)}
                    minRows={2}
                    className="w-auto"
                  />
                </div>
              </div>
              <Button
                type="settings"
                onClick={() => remove(index)}
                icon={<MdCancel />}
                label={t('common.actions.remove')}
              />
            </div>
          ))}
        </div>
        {messages.length === 0 && (
          <div className="grid h-[400px] place-items-center [&_button]:px-5">
            <div className={emptyNewMessage}>
              <MdOutlineTextsms />
              <span className={titleStyle}>
                {t('modals.main.settings.sections.message.no_messages')}
              </span>
              <span className={subtitleStyle}>
                {t('modals.main.settings.sections.message.add_some')}
              </span>
              {addButton}
            </div>
          </div>
        )}
      </PreferencesWrapper>
    </>
  );
}

export default MessageOptions;
