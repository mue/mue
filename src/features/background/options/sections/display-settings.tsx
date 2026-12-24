import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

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

export function CustomOrderRow() {
  const t = useT();
  const title = t('background.settings.custom_order.title');

  return (
    <Row title={title} description={t('background.settings.custom_order.description')}>
      <Segmented
        name="background.customOrder"
        label={title}
        options={[
          { value: 'random', label: t('background.settings.custom_order.options.random') },
          { value: 'sorted', label: t('background.settings.custom_order.options.sorted') },
        ]}
      />
    </Row>
  );
}

export function DisplaySettings() {
  const t = useT();
  const information = useSetting('background.photoInformation');
  const map = useSetting('background.photoMap');

  return (
    <Group title={t('background.settings.display.title')}>
      <SwitchRow name="background.transition" title={t('background.settings.transition')} />

      <SwitchRow
        name="background.photoInformation"
        title={t('background.settings.photo_information')}
      />

      <SwitchRow
        name="background.photoMap"
        title={t('background.settings.show_map')}
        disabled={!information}
      />

      <SwitchRow
        name="background.mapCrosshair"
        title={t('background.settings.map_crosshair')}
        disabled={!information || !map}
      />
    </Group>
  );
}
