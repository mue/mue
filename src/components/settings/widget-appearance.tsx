import { Field } from '@mue/ui/field';

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n';
import { read, schema } from '@/lib/settings';

export type StyledWidget = 'greeting' | 'quote' | 'quoteInfo' | 'time';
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

  const fields = [
    { part: 'family', label: t('common.appearance.font.family'), items: fonts },
    {
      part: 'weight',
      label: t('common.appearance.font.weight.title'),
      items: [
        ...inherit,
        ...weights.map(([value, key]) => ({
          value: value as string,
          text: t(`common.appearance.font.weight.${key}`),
        })),
      ],
    },
    {
      part: 'style',
      label: t('common.appearance.font.style.title'),
      items: [
        ...inherit,
        ...styles.map((value) => ({
          value: value as string,
          text: t(`common.appearance.font.style.${value}`),
        })),
      ],
    },
  ] as const;

  return (
    <Row stacked title={title} reset={font}>
      <div className="grid grid-cols-[2fr_1fr_1fr] gap-3 pb-1.5 in-data-compact:grid-cols-2 in-data-compact:[&>:first-child]:col-span-2 max-sm:grid-cols-2 max-sm:[&>:first-child]:col-span-2">
        {fields.map(({ part, label, items }) => (
          <Field key={part} label={label}>
            <Dropdown
              fullWidth
              label={`${title}: ${label}`}
              name={`${font}.${part}`}
              searchable={part === 'family'}
              items={[...items]}
            />
          </Field>
        ))}
      </div>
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
