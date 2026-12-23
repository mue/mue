import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';

import { backgroundState } from '@/features/background/state';

export function DisplaySettings({ usingImage }: { usingImage: boolean }) {
  const t = useT();

  return (
    <>
      <Row>
        <Content
          title={t('background.settings.frequency.title')}
          subtitle={t('background.settings.frequency.description')}
        />

        <Action>
          <Dropdown
            name="background.frequency"
            label={t('background.settings.frequency.title')}
            onChange={() => backgroundState.setState({ startTime: Date.now() })}
            items={FREQUENCY_OPTIONS.map((option) => ({
              value: option.value,
              text: t(option.text),
            }))}
          />
        </Action>
      </Row>

      <Row final>
        <Content
          title={t('background.settings.display.title')}
          subtitle={t('background.settings.display.description')}
        />

        <Action>
          <Checkbox
            name="background.transition"
            text={t('background.settings.transition')}
            element=".other"
            disabled={!usingImage}
          />

          <Checkbox
            name="background.photoInformation"
            text={t('background.settings.photo_information')}
            element=".other"
          />

          <Checkbox
            name="background.photoMap"
            text={t('background.settings.show_map')}
            element=".other"
            disabled={!usingImage}
          />

          <Checkbox
            name="background.mapCrosshair"
            text={t('background.settings.map_crosshair')}
            element=".other"
            disabled={!usingImage}
          />
        </Action>
      </Row>
    </>
  );
}
