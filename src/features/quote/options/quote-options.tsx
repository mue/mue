import { MdPalette, MdSource } from 'react-icons/md';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Section } from '@/components/settings/section';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { quoteState } from '@/features/quote/state';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { QuoteResetButton, QuoteSourceDropdown } from '@/features/quote/options/quote-controls';
import { QuoteSource } from '@/features/quote/options/quote-source';
import { QuoteAppearance } from '@/features/quote/options/quote-appearance';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function QuoteOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const authorDetails = useSetting('quote.authorDetails');

  if (currentSubSection === 'source') return <QuoteSource />;
  if (currentSubSection === 'appearance') return <QuoteAppearance />;

  return (
    <>
      <Header
        title={t('quote.settings.title')}
        setting="quote.enabled"
        element=".quotediv"
        visibilityToggle
      />
      <PreferencesWrapper setting="quote.enabled" zoomSetting="quote.zoom" visibilityToggle>
        <Section
          icon={<MdPalette />}
          title={t('common.appearance.title')}
          subtitle={t('quote.settings.appearance.description')}
          onClick={() => onSubSectionChange('appearance', sectionName)}
        >
          <QuoteResetButton stopPropagation />
        </Section>
        <Section
          icon={<MdSource />}
          title={t('background.settings.source.title')}
          subtitle={t('quote.settings.source.description')}
          onClick={() => onSubSectionChange('source', sectionName)}
        >
          <QuoteSourceDropdown />
        </Section>
        <Row>
          <Content
            title={t('quote.settings.buttons.title')}
            subtitle={t('quote.settings.buttons.description')}
          />
          <Action>
            <Checkbox name="quote.buttons.copy" text={t('quote.settings.buttons.copy')} />
            <Checkbox name="quote.buttons.share" text={t('quote.widget.share')} />
            <Checkbox name="quote.buttons.favourite" text={t('quote.settings.buttons.favourite')} />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('quote.settings.frequency.title')}
            subtitle={t('quote.settings.frequency.description')}
          />
          <Action>
            <Dropdown
              name="quote.frequency"
              label={t('quote.settings.frequency.title')}
              onChange={() => quoteState.setState({ startTime: Date.now() })}
              items={FREQUENCY_OPTIONS.map((option) => ({
                value: option.value,
                text: t(option.text),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t('settings.controls.additional_settings')}
            subtitle={t('quote.settings.description')}
          />
          <Action>
            <Checkbox
              name="quote.authorDetails"
              text={t('quote.settings.author_details')}
              element=".other"
            />
            <Checkbox
              name="quote.authorLink"
              text={t('quote.settings.author_link')}
              element=".other"
              disabled={!authorDetails}
            />
            <Checkbox
              name="quote.authorImage"
              text={t('quote.settings.author_img')}
              element=".other"
              disabled={!authorDetails}
            />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default QuoteOptions;
