import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import values from '@/config/slider-values.json';
import { mainTitleStyle, subtitleStyle } from '@/components/classes';
import { clearSettings } from '@/lib/settings';

export function ExperimentalOptions() {
  const t = useT();

  return (
    <>
      <span className={mainTitleStyle}>
        {t('modals.main.settings.sections.experimental.title')}
      </span>
      <span className={subtitleStyle}>
        {t('modals.main.settings.sections.experimental.warning')}
      </span>
      <Row>
        <Content title={t('modals.main.settings.sections.experimental.developer')} />
        <Action>
          <Checkbox
            name="debug"
            text={t('modals.main.settings.sections.experimental.debug_hotkey')}
            element=".other"
          />
          <Slider
            title={t('modals.main.settings.sections.experimental.debug_timeout')}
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
            onClick={() => toast(t('modals.main.settings.sections.experimental.toast_success'))}
            label={t('modals.main.settings.sections.experimental.normal_toast')}
          />
          <Button
            type="settings"
            onClick={() =>
              toast.success(t('modals.main.settings.sections.experimental.toast_success'))
            }
            label={t('modals.main.settings.sections.experimental.achievement_toast')}
          />
        </Action>
      </Row>
      <Row final>
        <Content title={t('modals.main.settings.sections.experimental.data_section')} />
        <Action>
          <Button
            type="settings"
            onClick={() => clearSettings()}
            label={t('modals.main.settings.sections.experimental.clear_localstorage')}
          />
        </Action>
      </Row>
    </>
  );
}

export default ExperimentalOptions;
