import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n';
import { read, schema } from '@/lib/settings';

export type StyledWidget = 'greeting' | 'quote' | 'time';
type Font = `${StyledWidget}.font` | 'app.widgetFont' | 'app.settingsFont';

const fonts = googleFonts.map((font) => ({ value: font, text: font }));
const weights = [
  ['100', 'thin'],
  ['200', 'extra_light'],
  ['300', 'light'],
  ['400', 'normal'],
  ['500', 'medium'],
  ['600', 'semi_bold'],
  ['700', 'bold'],
  ['800', 'extra_bold'],
] as const;

const styles = ['normal', 'italic', 'oblique'] as const;

export function FontRow({ font, title }: { font: Font; title: string }) {
  const t = useT();
  const unset = read(schema, `${font}.weight`) === '';
  const inherit = unset ? [{ value: '', text: t('common.actions.default') }] : [];

  return (
    <Row title={title} reset={font}>
      <Dropdown label={title} name={`${font}.family`} searchable items={fonts} />

      <Dropdown
        label={t('common.appearance.font.weight.title')}
        name={`${font}.weight`}
        items={[
          ...inherit,
          ...weights.map(([value, key]) => ({
            value: value as string,
            text: t(`common.appearance.font.weight.${key}`),
          })),
        ]}
      />

      <Dropdown
        label={t('common.appearance.font.style.title')}
        name={`${font}.style`}
        items={[
          ...inherit,
          ...styles.map((value) => ({
            value: value as string,
            text: t(`common.appearance.font.style.${value}`),
          })),
        ]}
      />
    </Row>
  );
}

type Props = { widget: StyledWidget; title?: string };

export function FontAndColour({ widget, title }: Props) {
  const t = useT();
  const colour = t('common.appearance.color.title');

  return (
    <Group title={title}>
      <FontRow font={`${widget}.font`} title={t('common.appearance.font.title')} />

      <Row title={colour} reset={`${widget}.colour`}>
        <ColourPicker name={`${widget}.colour`} label={colour} />
      </Row>
    </Group>
  );
}

export function WidgetAppearance({ widget }: { widget: StyledWidget }) {
  const t = useT();

  return <FontAndColour widget={widget} title={t('common.appearance.title')} />;
}
