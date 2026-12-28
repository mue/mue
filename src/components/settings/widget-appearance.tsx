import { LaptopIcon } from 'lucide-react';

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { CssEditor } from '@/components/settings/controls/css-editor';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FontPreviews, previewStack } from '@/components/settings/font-previews';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { WidgetSurface } from '@/components/settings/surface-rows';
import { useT } from '@/lib/i18n';
import { read, schema, useSetting } from '@/lib/settings';

import { DEVICE_FONTS, FONT_NAMES } from '@/features/settings/api/look/fonts';
import { PARTS } from '@/features/widgets/parts';
import type { StyledSection } from '@/features/widgets/registry/registry';

type Font = `${StyledSection}.font` | 'app.widgetFont' | 'app.settingsFont';

const [standard, ...others] = FONT_NAMES.map((font) => ({
  value: font,
  text: font,
  font: previewStack(font),
}));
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
  const { family: pageFont } = useSetting('app.widgetFont');
  const unset = read(schema, `${font}.weight`) === '';

  const inherit = (text: string) => {
    return unset ? [{ value: '', text, note: t('common.actions.default') }] : [];
  };

  const onDevice = DEVICE_FONTS.map((value) => ({
    value: value as string,
    text: t(`common.appearance.font.device.options.${value}`),
    note: t('common.appearance.font.device.note'),
    icon: <LaptopIcon aria-hidden className="block text-[15px]" />,
    font: previewStack(value),
  }));

  const families = [standard!, ...onDevice, ...others];

  const shared = families.find(({ value }) => value === pageFont) ?? standard!;

  const fonts = unset
    ? [
        { value: '', text: shared.text, font: shared.font, note: t('common.actions.default') },
        ...families,
      ]
    : families;

  const fields = [
    { part: 'family', label: t('common.appearance.font.family'), items: fonts },
    {
      part: 'weight',
      label: t('common.appearance.font.weight.title'),
      items: [
        ...inherit(t('common.appearance.font.weight.title')),
        ...weights.map(([value, key]) => ({
          value: value as string,
          text: t(`common.appearance.font.weight.${key}`),
          preview: { fontWeight: Number(value) },
        })),
      ],
    },
    {
      part: 'style',
      label: t('common.appearance.font.style.title'),
      items: [
        ...inherit(t('common.appearance.font.style.title')),
        ...styles.map((value) => ({
          value: value as string,
          text: t(`common.appearance.font.style.${value}`),
          preview: { fontStyle: value },
        })),
      ],
    },
  ] as const;

  return (
    <Row title={title} reset={font}>
      <FontPreviews families={FONT_NAMES} />

      <div className="grid grid-cols-[180px_140px_130px] gap-2 in-data-compact:grid-cols-[repeat(2,116px)] in-data-compact:[&>:first-child]:col-span-2 max-md:grid-cols-[repeat(2,130px)] max-md:[&>:first-child]:col-span-2">
        {fields.map(({ part, label, items }) => (
          <Dropdown
            key={part}
            fullWidth
            label={`${title}: ${label}`}
            name={`${font}.${part}`}
            searchable={part === 'family'}
            items={[...items]}
          />
        ))}
      </div>
    </Row>
  );
}

type Props = { widget: StyledSection; title?: string; boxed?: boolean };

export function FontAndColour({ widget, title, boxed = true }: Props) {
  const t = useT();
  const colour = t('common.appearance.color.title');

  return (
    <Group title={title}>
      {boxed && <WidgetSurface widget={widget} />}
      <FontRow font={`${widget}.font`} title={t('common.appearance.font.title')} />

      <Row title={colour} reset={`${widget}.colour`}>
        <ColourPicker name={`${widget}.colour`} label={colour} />
      </Row>
    </Group>
  );
}

export function WidgetAppearance({ widget, boxed }: Omit<Props, 'title'>) {
  const t = useT();
  const css = t('settings.advanced.custom_css.title');

  return (
    <>
      <FontAndColour widget={widget} title={t('common.appearance.title')} boxed={boxed} />

      <Group title={css}>
        <div className="p-3">
          <CssEditor
            name={`${widget}.css`}
            label={css}
            placeholder={`[data-part="${PARTS[widget][0]}"] {\n  letter-spacing: 1px;\n}`}
          />
        </div>
      </Group>
    </>
  );
}
