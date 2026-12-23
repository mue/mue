import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n/translation-context';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { getRawSetting, setRawSetting } from '@/lib/settings';

const background = 'modals.main.settings.sections.background';

export function DisplaySettings({ usingImage }: { usingImage: boolean }) {
  const t = useT();

  return (
    <>
      <Row>
        <Content
          title={t(`${background}.frequency.title`)}
          subtitle={t(`${background}.frequency.subtitle`)}
        />
        <Action>
          <Dropdown
            name="backgroundFrequency"
            label={t(`${background}.frequency.title`)}
            onChange={(value: string) => {
              setRawSetting('backgroundStartTime', String(Date.now()));
              if (getRawSetting('backgroundFrequency') === 'refresh' && value !== 'refresh') {
                clearQueuesOnSettingChange('backgroundFrequency');
              }
              window.dispatchEvent(
                new CustomEvent('frequencyChanged', { detail: { type: 'background' } }),
              );
            }}
            items={FREQUENCY_OPTIONS.map((option: { value: string; text: string }) => ({
              value: option.value,
              text: t(option.text),
            }))}
          />
        </Action>
      </Row>
      <Row final>
        <Content
          title={t(`${background}.display`)}
          subtitle={t(`${background}.display_subtitle`)}
        />
        <Action>
          <Checkbox
            name="bgtransition"
            text={t(`${background}.transition`)}
            element=".other"
            disabled={!usingImage}
          />
          <Checkbox
            name="photoInformation"
            text={t(`${background}.photo_information`)}
            element=".other"
          />
          <Checkbox
            name="photoMap"
            text={t(`${background}.show_map`)}
            element=".other"
            disabled={!usingImage}
          />
          <Checkbox
            name="mapCrosshair"
            text={t(`${background}.map_crosshair`)}
            element=".other"
            disabled={!usingImage}
          />
        </Action>
      </Row>
    </>
  );
}
