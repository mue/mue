import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import values from '@/config/slider-values.json';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { filterItems } from '@/features/background/options/sections/items';

export function EffectsSettings() {
  const t = useT();
  const filter = useSetting('background.filter');

  const slider = (
    name: 'background.blur' | 'background.brightness' | 'background.filterAmount',
    title: string,
  ) => {
    return (
      <Slider
        title={title}
        name={name}
        min="0"
        max="100"
        marks={values.background}
        element="#backgroundImage"
      />
    );
  };

  return (
    <Row final>
      <Content
        title={t('background.settings.effects.title')}
        subtitle={t('background.settings.effects.description')}
      />

      <Action>
        {slider('background.blur', t('background.settings.effects.blur'))}
        {slider('background.brightness', t('background.settings.effects.brightness'))}

        <Dropdown
          label={t('background.settings.effects.filters.title')}
          name="background.filter"
          element="#backgroundImage"
          items={filterItems(t)}
        />

        {filter !== 'none' &&
          slider('background.filterAmount', t('background.settings.effects.filters.amount'))}
      </Action>
    </Row>
  );
}
