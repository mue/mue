import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n/translation-context';
import values from '@/config/slider-values.json';
import { mainTitleStyle, subtitleStyle } from '@/components/classes';
import { clearSettings } from '@/lib/settings';

const section = 'modals.main.settings.sections.experimental';
export function ExperimentalOptions() {
  const t = useT();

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
            onClick={() => clearSettings()}
            label={t(`${section}.clear_localstorage`)}
          />
        </Action>
      </Row>
    </>
  );
}

export default ExperimentalOptions;
