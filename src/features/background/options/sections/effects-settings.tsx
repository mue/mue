import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { filterItems } from '@/features/background/options/sections/items';

function EffectRow({
  name,
  title,
}: {
  name: 'background.blur' | 'background.brightness' | 'background.filterAmount';
  title: string;
}) {
  return (
    <Row title={title} reset={name}>
      <Slider title={title} name={name} min={0} max={100} unit="%" element="#backgroundImage" />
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

      <Row title={filterTitle}>
        <Dropdown
          label={filterTitle}
          name="background.filter"
          element="#backgroundImage"
          items={filterItems(t)}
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
