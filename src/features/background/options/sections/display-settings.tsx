import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { getRawSetting, setRawSetting } from '@/lib/settings';

export function DisplaySettings({ usingImage }: { usingImage: boolean }) {
  const t = useT();

  return (
    <>
      <Row>
        <Content
          title={t('modals.main.settings.sections.background.frequency.title')}
          subtitle={t('modals.main.settings.sections.background.frequency.subtitle')}
        />
        <Action>
          <Dropdown
            name="backgroundFrequency"
            label={t('modals.main.settings.sections.background.frequency.title')}
            onChange={(value: string) => {
              setRawSetting('backgroundStartTime', String(Date.now()));
              if (getRawSetting('backgroundFrequency') === 'refresh' && value !== 'refresh') {
                clearQueuesOnSettingChange('backgroundFrequency');
              }
              window.dispatchEvent(
                new CustomEvent('frequencyChanged', { detail: { type: 'background' } }),
              );
            }}
            items={FREQUENCY_OPTIONS.map((option) => ({
              value: option.value,
              text: t(option.text),
            }))}
          />
        </Action>
      </Row>
      <Row final>
        <Content
          title={t('modals.main.settings.sections.background.display')}
          subtitle={t('modals.main.settings.sections.background.display_subtitle')}
        />
        <Action>
          <Checkbox
            name="bgtransition"
            text={t('modals.main.settings.sections.background.transition')}
            element=".other"
            disabled={!usingImage}
          />
          <Checkbox
            name="photoInformation"
            text={t('modals.main.settings.sections.background.photo_information')}
            element=".other"
          />
          <Checkbox
            name="photoMap"
            text={t('modals.main.settings.sections.background.show_map')}
            element=".other"
            disabled={!usingImage}
          />
          <Checkbox
            name="mapCrosshair"
            text={t('modals.main.settings.sections.background.map_crosshair')}
            element=".other"
            disabled={!usingImage}
          />
        </Action>
      </Row>
    </>
  );
}
