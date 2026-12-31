import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Row, SwitchRow } from '@/components/settings/row';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { renewSizedPacks } from '@/features/background/api/packs/quality';
import { backgroundState } from '@/features/background/state';

export function FrequencyRow() {
  const t = useT();
  const title = t('background.settings.frequency.title');

  return (
    <Row title={title}>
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

export function MovingRows() {
  const t = useT();
  const moving = useSetting('background.moving');
  const title = t('background.settings.moving.speed.title');

  return (
    <>
      <SwitchRow name="background.moving" title={t('background.settings.moving.title')} />

      {moving && (
        <Row title={title}>
          <Segmented
            name="background.movingSpeed"
            label={title}
            options={(['slow', 'medium', 'fast'] as const).map((value) => ({
              value,
              label: t(`background.settings.moving.speed.options.${value}`),
            }))}
          />
        </Row>
      )}
    </>
  );
}

export function CustomOrderRow() {
  const t = useT();
  const title = t('background.settings.custom_order.title');

  return (
    <Row title={title}>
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

export function QualityRow() {
  const t = useT();
  const title = t('background.settings.quality.title');

  return (
    <Row title={title}>
      <Dropdown
        label={title}
        name="background.quality"
        onChange={renewSizedPacks}
        items={(['auto', 'datasaver', 'normal', 'high'] as const).map((value) => ({
          value,
          text: t(`background.settings.quality.options.${value}`),
        }))}
      />
    </Row>
  );
}
