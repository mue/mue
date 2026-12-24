import { useStore } from 'zustand';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { settingsStore, useSetting, useWidgetScope, WidgetScope } from '@/lib/settings';

import { HiddenQuotes } from '@/features/quote/options/hidden-quotes';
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
    <Row title={frequency}>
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
  const packs = useSetting('quote.type') === 'quote_pack';
  const hidden = useStore(settingsStore, (state) => state.quote.exclude.length);

  if (currentSubSection === 'source') {
    return <QuoteSource />;
  }

  if (currentSubSection === 'hidden') {
    return (
      <WidgetScope value={null}>
        <HiddenQuotes />
      </WidgetScope>
    );
  }

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="quote.enabled">
        <Group>
          <Row
            title={t('background.settings.source.title')}
            onClick={() => onSubSectionChange('source', sectionName)}
          >
            <QuoteSourceDropdown />
          </Row>

          <FrequencyRow />

          {packs && (
            <Row
              title={t('quote.settings.hidden.title')}
              description={hidden > 0 && t('quote.settings.hidden.count', { count: hidden })}
              onClick={() => onSubSectionChange('hidden', sectionName)}
            />
          )}

          <ZoomRow name="quote.zoom" />
        </Group>

        <WidgetAppearance widget="quote" />
      </PreferencesWrapper>
    </>
  );
}
