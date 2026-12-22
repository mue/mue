import { Dropdown, Slider } from 'components/Form/Settings';
import { Action, Content, Row } from 'components/Layout/Settings/Item';
import { useT } from 'contexts';
import { useSetting } from 'lib/settings';
import values from 'utils/data/slider_values.json';
import { filterItems } from './items';

const background = 'modals.main.settings.sections.background';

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
      category="backgroundeffect"
      element="#backgroundImage"
    />
  );

  return (
    <Row final>
      <Content
        title={t(`${background}.effects.title`)}
        subtitle={t(`${background}.effects.subtitle`)}
      />
      <Action>
        {slider('blur', t(`${background}.effects.blur`), '0')}
        {slider('brightness', t(`${background}.effects.brightness`), '100')}
        <Dropdown
          label={t(`${background}.effects.filters.title`)}
          name="backgroundFilter"
          category="backgroundeffect"
          element="#backgroundImage"
          items={filterItems(t)}
        />
        {filter !== 'none' &&
          slider('backgroundFilterAmount', t(`${background}.effects.filters.amount`), '0')}
      </Action>
    </Row>
  );
}
