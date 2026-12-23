import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';

import { backgroundState } from '@/features/background/state';

export function FrequencyRow() {
  const t = useT();
  const title = t('background.settings.frequency.title');

  return (
    <Row title={title} description={t('background.settings.frequency.description')}>
      <Dropdown
        label={title}
        name="background.frequency"
        onChange={() => backgroundState.setState({ startTime: Date.now() })}
        items={FREQUENCY_OPTIONS.map((option) => ({
          value: option.value,
          text: t(option.text),
        }))}
      />
    </Row>
  );
}

export function DisplaySettings({ usingImage }: { usingImage: boolean }) {
  const t = useT();

  return (
    <Group title={t('background.settings.display.title')}>
      <SwitchRow
        name="background.transition"
        title={t('background.settings.transition')}
        element=".other"
        disabled={!usingImage}
      />

      <SwitchRow
        name="background.photoInformation"
        title={t('background.settings.photo_information')}
        element=".other"
      />

      <SwitchRow
        name="background.photoMap"
        title={t('background.settings.show_map')}
        element=".other"
        disabled={!usingImage}
      />

      <SwitchRow
        name="background.mapCrosshair"
        title={t('background.settings.map_crosshair')}
        element=".other"
        disabled={!usingImage}
      />
    </Group>
  );
}
