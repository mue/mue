import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import values from '@/config/slider-values.json';
import { mainTitleStyle, subtitleStyle } from '@/components/classes';
import { flushStorage, resetStorage } from '@/lib/storage/persisted';

export function ExperimentalOptions() {
  const t = useT();

  return (
    <>
      <span className={mainTitleStyle}>{t('settings.experimental.title')}</span>
      <span className={subtitleStyle}>{t('settings.experimental.warning')}</span>
      <Row>
        <Content title={t('settings.experimental.developer')} />
        <Action>
          <Checkbox
            name="experimental.debug"
            text={t('settings.experimental.debug_hotkey')}
            element=".other"
          />
          <Slider
            title={t('settings.experimental.debug_timeout')}
            name="experimental.debugTimeout"
            min="0"
            max="5000"
            step="100"
            marks={values.experimental}
            element=".other"
          />
          <Button
            type="settings"
            onClick={() => toast(t('settings.experimental.toast.success'))}
            label={t('settings.experimental.toast.normal')}
          />
          <Button
            type="settings"
            onClick={() => toast.success(t('settings.experimental.toast.success'))}
            label={t('settings.experimental.toast.achievement')}
          />
        </Action>
      </Row>
      <Row final>
        <Content title={t('settings.experimental.data')} />
        <Action>
          <Button
            type="settings"
            onClick={async () => {
              resetStorage();
              await flushStorage();
              window.location.reload();
            }}
            label={t('settings.experimental.clear_storage')}
          />
        </Action>
      </Row>
    </>
  );
}

export default ExperimentalOptions;
