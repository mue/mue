import { Slider } from '@/components/settings/controls/slider';
import { Tiles } from '@/components/settings/controls/tiles';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

import { Photo } from '@/features/background/components/photo';

const FILTERS = {
  none: 0,
  grayscale: 100,
  sepia: 100,
  invert: 100,
  saturate: 30,
  contrast: 50,
} as const;

type Filter = keyof typeof FILTERS;

const filterNames = Object.keys(FILTERS) as Filter[];

function EffectRow({
  name,
  title,
}: {
  name: 'background.blur' | 'background.brightness' | 'background.filterAmount';
  title: string;
}) {
  return (
    <Row title={title} reset={name === 'background.filterAmount' ? undefined : name}>
      <Slider title={title} name={name} min={0} max={100} unit="%" />
    </Row>
  );
}

export function EffectsSettings() {
  const t = useT();
  const filter = useSetting('background.filter');
  const filterTitle = t('background.settings.effects.filters.title');

  return (
    <Group title={t('background.settings.effects.title')}>
      <EffectRow name="background.blur" title={t('background.settings.effects.blur')} />
      <EffectRow name="background.brightness" title={t('background.settings.effects.brightness')} />

      <Row stacked title={filterTitle}>
        <Tiles
          name="background.filter"
          label={filterTitle}
          onChange={(value) => setSetting('background.filterAmount', FILTERS[value as Filter])}
          options={filterNames.map((value) => ({
            value,
            label:
              value === 'none'
                ? t('navbar.settings.refresh.options.none')
                : t(`background.settings.effects.filters.options.${value}`),
            preview: (
              <Photo
                filters={{ blur: 0, brightness: 100, filter: value, amount: FILTERS[value] }}
              />
            ),
          }))}
        />
      </Row>

      {filter !== 'none' && (
        <EffectRow
          name="background.filterAmount"
          title={t('background.settings.effects.filters.amount')}
        />
      )}
    </Group>
  );
}
