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

const section = 'modals.main.settings.sections.appearance';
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
  const key = `${section}.${type}_font` as const;

  return (
    <Row>
      <Content title={t(`${key}.title`)} subtitle={t(`${key}.description`)} />
      <Action>
        <Dropdown label={t(`${key}.custom`)} name={`${type}Font`} searchable items={fonts} />
        <Dropdown
          label={t(`${key}.weight.title`)}
          name={`${type}FontWeight`}
          items={weights.map(([value, name]) => ({ value, text: t(`${key}.weight.${name}`) }))}
        />
        <Dropdown
          label={t(`${key}.style.title`)}
          name={`${type}FontStyle`}
          items={styles.map((value) => ({ value, text: t(`${key}.style.${value}`) }))}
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
          title={t('modals.main.settings.sections.appearance.title')}
          secondaryTitle={t('modals.main.settings.sections.appearance.accessibility.title')}
          report={false}
        />
        <Row final>
          <Content
            title={t('modals.main.settings.sections.appearance.accessibility.title')}
            subtitle={t('modals.main.settings.sections.appearance.accessibility.description')}
          />
          <Action>
            <Dropdown
              label={t('modals.main.settings.sections.appearance.accessibility.text_shadow.title')}
              name="textBorder"
              items={[
                {
                  value: 'new',
                  text: t('modals.main.settings.sections.appearance.accessibility.text_shadow.new'),
                },
                {
                  value: 'true',
                  text: t('modals.main.settings.sections.appearance.accessibility.text_shadow.old'),
                },
                {
                  value: 'none',
                  text: t(
                    'modals.main.settings.sections.appearance.accessibility.text_shadow.none',
                  ),
                },
              ]}
            />
            <Checkbox
              text={t('modals.main.settings.sections.appearance.accessibility.animations')}
              name="animations"
            />
            <Slider
              title={t('modals.main.settings.sections.appearance.accessibility.toast_duration')}
              name="toastDisplayTime"
              default="2500"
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
      <Header title={t('modals.main.settings.sections.appearance.title')} report={false} />
      <Section
        title={t('modals.main.settings.sections.appearance.accessibility.title')}
        subtitle={t('modals.main.settings.sections.appearance.accessibility.description')}
        icon={<MdAccessibility />}
        onClick={() => onSubSectionChange('accessibility', sectionName)}
      />
      <Row>
        <Content
          title={t('modals.main.settings.sections.appearance.theme.title')}
          subtitle={t('modals.main.settings.sections.appearance.theme.description')}
        />
        <Action>
          <Radio
            name="theme"
            options={(['auto', 'light', 'dark'] as const).map((value) => ({
              name: t(`modals.main.settings.sections.appearance.theme.${value}`),
              value,
            }))}
          />
        </Action>
      </Row>
      <FontOptions type="widget" />
      <FontOptions type="settings" />
      <Row final>
        <Content
          title={t('modals.main.settings.sections.appearance.style.title')}
          subtitle={t('modals.main.settings.sections.appearance.style.description')}
        />
        <Action>
          <Radio
            name="widgetStyle"
            element=".other"
            options={[
              { name: t('modals.main.settings.sections.appearance.style.legacy'), value: 'legacy' },
              { name: t('modals.main.settings.sections.appearance.style.new'), value: 'new' },
            ]}
          />
        </Action>
      </Row>
    </>
  );
}

export default AppearanceOptions;
