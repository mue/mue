import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { settingsStore, useSettingActions, useWidgetScope } from '@/lib/settings';

import { shownQuotes } from '@/features/quote/api/links';
import { useFollowedQuote } from '@/features/quote/hooks/use-followed-quote';
import { isInRow } from '@/features/widgets/api/pairs';
import { WidgetHeader } from '@/features/widgets/options/widget-header';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';

function QuoteRow() {
  const t = useT();
  const nameOf = useWidgetNames();
  const { setSetting } = useSettingActions();
  const quotes = useStore(settingsStore, useShallow(shownQuotes));
  const followed = useFollowedQuote();

  if (quotes.length < 2 || followed === null) {
    return null;
  }

  const title = t('quote_info.settings.quote');

  return (
    <Row title={title}>
      <Dropdown
        key={followed}
        label={title}
        value={followed}
        onChange={(id) => setSetting('quoteInfo.quote', id)}
        items={quotes.map((id) => ({ value: id, text: nameOf(id) }))}
      />
    </Row>
  );
}

export function QuoteInfoQuick() {
  const t = useT();
  const id = useWidgetScope();
  const inRow = useStore(settingsStore, ({ widgets }) => isInRow(widgets.items, id));

  return (
    <>
      <QuoteRow />
      <SwitchRow name="quoteInfo.image" title={t('quote_info.settings.image')} />
      <SwitchRow name="quoteInfo.link" title={t('quote_info.settings.link')} />

      {inRow && <SwitchRow name="quoteInfo.beneath" title={t('quote_info.settings.beneath')} />}
    </>
  );
}

export function QuoteInfoOptions() {
  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="quoteInfo.enabled">
        <Group>
          <QuoteInfoQuick />
          <ZoomRow name="quoteInfo.zoom" />
        </Group>

        <WidgetAppearance widget="quoteInfo" />
      </PreferencesWrapper>
    </>
  );
}
