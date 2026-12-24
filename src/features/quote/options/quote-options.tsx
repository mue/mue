import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';

import { QuoteSourceDropdown, useQuotePacks } from '@/features/quote/options/quote-controls';
import { QuoteSource } from '@/features/quote/options/quote-source';
import { setQuoteSlot } from '@/features/quote/state';
import type { SectionProps } from '@/features/settings/settings';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

function FrequencyRow() {
  const t = useT();
  const scope = useWidgetScope();
  const frequency = t('quote.settings.frequency.title');

  return (
    <Row
      title={frequency}
      description={
        <span className="in-data-compact:hidden">{t('quote.settings.frequency.description')}</span>
      }
    >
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
  );
}

export function QuoteQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const custom = useSetting('quote.type') === 'custom';
  const packs = useQuotePacks().length;

  return (
    <>
      <PageRow
        title={t('background.settings.source.title')}
        value={
          custom
            ? t('quote.settings.custom.title')
            : t('background.settings.source.pack_count', { count: packs })
        }
        onClick={() => onSubSectionChange('source', sectionName)}
      />

      <FrequencyRow />
    </>
  );
}

export function QuoteOptions({ currentSubSection, onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const authorDetails = useSetting('quote.authorDetails');

  if (currentSubSection === 'source') {
    return <QuoteSource />;
  }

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

          <FrequencyRow />

          <ZoomRow name="quote.zoom" />
        </Group>

        <WidgetAppearance widget="quote" />

        <Group title={t('quote.settings.author')}>
          <SwitchRow name="quote.authorDetails" title={t('quote.settings.author_details')} />

          <SwitchRow
            name="quote.authorLink"
            title={t('quote.settings.author_link')}
            disabled={!authorDetails}
          />

          <SwitchRow
            name="quote.authorImage"
            title={t('quote.settings.author_img')}
            disabled={!authorDetails}
          />
        </Group>
      </PreferencesWrapper>
    </>
  );
}
