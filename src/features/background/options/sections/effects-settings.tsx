import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import values from '@/config/slider-values.json';
import { filterItems } from '@/features/background/options/sections/items';

export function EffectsSettings() {
  const t = useT();
  const filter = useSetting('backgroundFilter');
  const slider = (name: string, title: string, fallback: string) => (
    <Slider
      title={title}
      name={name}
      min="0"
      max="100"
      default={fallback}
      marks={values.background}
      element="#backgroundImage"
    />
  );

  return (
    <Row final>
      <Content
        title={t('background.settings.effects.title')}
        subtitle={t('background.settings.effects.description')}
      />
      <Action>
        {slider('blur', t('background.settings.effects.blur'), '0')}
        {slider('brightness', t('background.settings.effects.brightness'), '100')}
        <Dropdown
          label={t('background.settings.effects.filters.title')}
          name="backgroundFilter"
          element="#backgroundImage"
          items={filterItems(t)}
        />
        {filter !== 'none' &&
          slider('backgroundFilterAmount', t('background.settings.effects.filters.amount'), '0')}
      </Action>
    </Row>
  );
}
