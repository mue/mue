import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';

import { QuoteSourceDropdown } from '@/features/quote/options/quote-controls';
import { QuoteSource } from '@/features/quote/options/quote-source';
import { setQuoteSlot } from '@/features/quote/state';
import type { SectionProps } from '@/features/settings/settings';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function QuoteOptions({ currentSubSection, onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const scope = useWidgetScope();
  const authorDetails = useSetting('quote.authorDetails');

  if (currentSubSection === 'source') {
    return <QuoteSource />;
  }

  const frequency = t('quote.settings.frequency.title');

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="quote.enabled">
        <Group>
          <Row
            title={t('background.settings.source.title')}
            description={t('quote.settings.source.description')}
            onClick={() => onSubSectionChange('source', sectionName)}
          >
            <QuoteSourceDropdown />
          </Row>

          <Row title={frequency} description={t('quote.settings.frequency.description')}>
            <Dropdown
              label={frequency}
              name="quote.frequency"
              onChange={() => setQuoteSlot(scope, { startTime: Date.now() })}
              items={FREQUENCY_OPTIONS.map((option) => ({
                value: option.value,
                text: t(option.text),
              }))}
            />
          </Row>

          <ZoomRow name="quote.zoom" />
        </Group>

        <WidgetAppearance widget="quote" />

        <Group title={t('quote.settings.author')}>
          <SwitchRow
            name="quote.authorDetails"
            title={t('quote.settings.author_details')}
            element=".other"
          />

          <SwitchRow
            name="quote.authorLink"
            title={t('quote.settings.author_link')}
            element=".other"
            disabled={!authorDetails}
          />

          <SwitchRow
            name="quote.authorImage"
            title={t('quote.settings.author_img')}
            element=".other"
            disabled={!authorDetails}
          />
        </Group>

        <Group title={t('quote.settings.buttons.title')}>
          <SwitchRow name="quote.buttons.copy" title={t('quote.settings.buttons.copy')} />
          <SwitchRow name="quote.buttons.share" title={t('quote.widget.share')} />
          <SwitchRow name="quote.buttons.favourite" title={t('quote.settings.buttons.favourite')} />
        </Group>
      </PreferencesWrapper>
    </>
  );
}
