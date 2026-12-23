import { useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Slider } from '@/components/settings/controls/slider';
import { fieldLabel } from '@/components/settings/controls/control';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n/translation-context';
import values from '@/config/slider-values.json';
import EventBus from '@/lib/eventbus';
import { mainTitleStyle, subtitleStyle } from '@/components/classes';

const section = 'modals.main.settings.sections.experimental';
const input =
  'h-14 rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-0 text-[1rem] text-glass-foreground outline-none transition duration-200 hover:border-glass-foreground focus:border-glass-foreground';

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className={fieldLabel}>{label}</span>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        className={input}
      />
    </label>
  );
}

export function ExperimentalOptions() {
  const t = useT();
  const [type, setType] = useState('');
  const [name, setName] = useState('');

  return (
    <>
      <span className={mainTitleStyle}>{t(`${section}.title`)}</span>
      <span className={subtitleStyle}>{t(`${section}.warning`)}</span>
      <Row>
        <Content title={t(`${section}.developer`)} />
        <Action>
          <Checkbox name="debug" text={t(`${section}.debug_hotkey`)} element=".other" />
          <Slider
            title={t(`${section}.debug_timeout`)}
            name="debugtimeout"
            min="0"
            max="5000"
            default="0"
            step="100"
            marks={values.experimental}
            element=".other"
          />
          <p className="w-full text-left">{t(`${section}.send_event`)}</p>
          <Field label={t(`${section}.event_type`)} value={type} onChange={setType} />
          <Field label={t(`${section}.event_name`)} value={name} onChange={setName} />
          <Button
            type="settings"
            onClick={() => EventBus.emit(type, name)}
            label={t('common.actions.send')}
          />
          <Button
            type="settings"
            onClick={() => toast(t(`${section}.toast_success`))}
            label={t(`${section}.normal_toast`)}
          />
          <Button
            type="settings"
            onClick={() => toast.success(t(`${section}.toast_success`))}
            label={t(`${section}.achievement_toast`)}
          />
        </Action>
      </Row>
      <Row final>
        <Content title={t(`${section}.data_section`)} />
        <Action>
          <Button
            type="settings"
            onClick={() => localStorage.clear()}
            label={t(`${section}.clear_localstorage`)}
          />
        </Action>
      </Row>
    </>
  );
}

export default ExperimentalOptions;
