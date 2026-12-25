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

export function DisplaySettings({ onPhoto }: { onPhoto: () => void }) {
  const t = useT();
  const fit = t('background.settings.fit.title');

  return (
    <Group title={t('background.settings.display.title')}>
      <Row title={fit}>
        <Segmented
          name="background.fit"
          label={fit}
          options={(['fill', 'fit'] as const).map((value) => ({
            value,
            label: t(`background.settings.fit.options.${value}`),
          }))}
        />
      </Row>

      <SwitchRow name="background.transition" title={t('background.settings.transition')} />
      <Row title={t('background.settings.photo.title')} onClick={onPhoto} />
    </Group>
  );
}
