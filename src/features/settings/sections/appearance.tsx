import { MdAccessibility } from 'react-icons/md';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Radio } from '@/components/settings/controls/radio';
import { Slider } from '@/components/settings/controls/slider';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n/translation-context';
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
  const key = `${section}.${type}_font`;

  return (
    <Row>
      <Content title={t(`${key}.title`)} subtitle={t(`${key}.description`)} />
      <Action>
        <Dropdown
          label={t(`${key}.custom`)}
          name={`${type}Font`}
          category="other"
          searchable
          items={fonts}
        />
        <Dropdown
          label={t(`${key}.weight.title`)}
          name={`${type}FontWeight`}
          category="other"
          items={weights.map(([value, name]) => ({ value, text: t(`${key}.weight.${name}`) }))}
        />
        <Dropdown
          label={t(`${key}.style.title`)}
          name={`${type}FontStyle`}
          category="other"
          items={styles.map((value) => ({ value, text: t(`${key}.style.${value}`) }))}
        />
      </Action>
    </Row>
  );
}

export function AppearanceOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const accessibility = `${section}.accessibility`;

  if (currentSubSection === 'accessibility') {
    return (
      <>
        <Header
          title={t(`${section}.title`)}
          secondaryTitle={t(`${accessibility}.title`)}
          report={false}
        />
        <Row final>
          <Content
            title={t(`${accessibility}.title`)}
            subtitle={t(`${accessibility}.description`)}
          />
          <Action>
            <Dropdown
              label={t(`${accessibility}.text_shadow.title`)}
              name="textBorder"
              category="other"
              items={[
                { value: 'new', text: t(`${accessibility}.text_shadow.new`) },
                { value: 'true', text: t(`${accessibility}.text_shadow.old`) },
                { value: 'none', text: t(`${accessibility}.text_shadow.none`) },
              ]}
            />
            <Checkbox text={t(`${accessibility}.animations`)} name="animations" category="other" />
            <Slider
              title={t(`${accessibility}.toast_duration`)}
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
      <Header title={t(`${section}.title`)} report={false} />
      <Section
        title={t(`${accessibility}.title`)}
        subtitle={t(`${accessibility}.description`)}
        icon={<MdAccessibility />}
        onClick={() => onSubSectionChange('accessibility', sectionName)}
      />
      <Row>
        <Content title={t(`${section}.theme.title`)} subtitle={t(`${section}.theme.description`)} />
        <Action>
          <Radio
            name="theme"
            options={(['auto', 'light', 'dark'] as const).map((value) => ({
              name: t(`${section}.theme.${value}`),
              value,
            }))}
            category="other"
          />
        </Action>
      </Row>
      <FontOptions type="widget" />
      <FontOptions type="settings" />
      <Row final>
        <Content title={t(`${section}.style.title`)} subtitle={t(`${section}.style.description`)} />
        <Action>
          <Radio
            name="widgetStyle"
            element=".other"
            options={[
              { name: t(`${section}.style.legacy`), value: 'legacy' },
              { name: t(`${section}.style.new`), value: 'new' },
            ]}
            category="widgets"
          />
        </Action>
      </Row>
    </>
  );
}

export default AppearanceOptions;
