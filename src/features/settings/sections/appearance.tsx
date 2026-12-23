import { MdAccessibility } from 'react-icons/md';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Radio } from '@/components/settings/controls/radio';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n';
import values from '@/config/slider-values.json';

const weights = [
  ['400', 'normal'],
  ['100', 'thin'],
  ['200', 'extra_light'],
  ['300', 'light'],
  ['500', 'medium'],
  ['600', 'semi_bold'],
  ['700', 'bold'],
  ['800', 'extra_bold'],
] as const;
const styles = ['normal', 'italic', 'oblique'] as const;
const fonts = googleFonts.map((font) => ({ value: font, text: font }));

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

function FontOptions({ type }: { type: 'widget' | 'settings' }) {
  const t = useT();
  const key = `settings.appearance.${type}_font` as const;

  return (
    <Row>
      <Content title={t(`${key}.title`)} subtitle={t(`${key}.description`)} />
      <Action>
        <Dropdown
          label={t('common.appearance.font.custom')}
          name={`app.${type}Font.family`}
          searchable
          items={fonts}
        />
        <Dropdown
          label={t('common.appearance.font.weight.title')}
          name={`app.${type}Font.weight`}
          items={weights.map(([value, name]) => ({
            value,
            text: t(`common.appearance.font.weight.${name}`),
          }))}
        />
        <Dropdown
          label={t('common.appearance.font.style.title')}
          name={`app.${type}Font.style`}
          items={styles.map((value) => ({
            value,
            text: t(`common.appearance.font.style.${value}`),
          }))}
        />
      </Action>
    </Row>
  );
}

export function AppearanceOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();

  if (currentSubSection === 'accessibility') {
    return (
      <>
        <Header
          title={t('settings.appearance.title')}
          secondaryTitle={t('settings.appearance.accessibility.title')}
          report={false}
        />
        <Row final>
          <Content
            title={t('settings.appearance.accessibility.title')}
            subtitle={t('settings.appearance.accessibility.description')}
          />
          <Action>
            <Dropdown
              label={t('settings.appearance.accessibility.text_shadow.title')}
              name="app.textShadow"
              items={[
                {
                  value: 'new',
                  text: t('settings.appearance.accessibility.text_shadow.options.new'),
                },
                {
                  value: 'true',
                  text: t('settings.appearance.accessibility.text_shadow.options.old'),
                },
                {
                  value: 'none',
                  text: t('settings.appearance.accessibility.text_shadow.options.none'),
                },
              ]}
            />
            <Checkbox
              text={t('settings.appearance.accessibility.animations')}
              name="app.animations"
            />
            <Slider
              title={t('settings.appearance.accessibility.toast_duration')}
              name="app.toastDuration"
              step="100"
              min="500"
              max="5000"
              marks={values.toast}
            />
          </Action>
        </Row>
      </>
    );
  }

  return (
    <>
      <Header title={t('settings.appearance.title')} report={false} />
      <Section
        title={t('settings.appearance.accessibility.title')}
        subtitle={t('settings.appearance.accessibility.description')}
        icon={<MdAccessibility />}
        onClick={() => onSubSectionChange('accessibility', sectionName)}
      />
      <Row>
        <Content
          title={t('settings.appearance.theme.title')}
          subtitle={t('settings.appearance.theme.description')}
        />
        <Action>
          <Radio
            name="app.theme"
            options={(['auto', 'light', 'dark'] as const).map((value) => ({
              name: t(`settings.appearance.theme.options.${value}`),
              value,
            }))}
          />
        </Action>
      </Row>
      <FontOptions type="widget" />
      <FontOptions type="settings" />
      <Row final>
        <Content
          title={t('settings.appearance.style.title')}
          subtitle={t('settings.appearance.style.description')}
        />
        <Action>
          <Radio
            name="app.widgetStyle"
            element=".other"
            options={[
              { name: t('settings.appearance.style.options.legacy'), value: 'legacy' },
              { name: t('settings.appearance.style.options.new'), value: 'new' },
            ]}
          />
        </Action>
      </Row>
    </>
  );
}

export default AppearanceOptions;
