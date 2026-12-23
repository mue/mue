import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function RefreshQuick() {
  const t = useT();

  const title = t('refresh.settings.title');
  const background = t('background.settings.title');
  const quote = t('quote.settings.title');

  return (
    <>
      <Row
        title={title}
        description={
          <span className="in-data-compact:hidden">{t('refresh.settings.description')}</span>
        }
      >
        <Dropdown
          label={title}
          name="refresh.target"
          items={[
            { value: 'page', text: t('refresh.settings.options.page') },
            { value: 'background', text: background },
            { value: 'quote', text: quote },
            { value: 'quotebackground', text: `${quote} + ${background}` },
          ]}
        />
      </Row>

      <SwitchRow name="refresh.hover" title={t('widgets.settings.hover')} />
    </>
  );
}

export function RefreshOptions() {
  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="refresh.enabled">
        <Group>
          <RefreshQuick />
          <ZoomRow name="refresh.zoom" />
        </Group>
      </PreferencesWrapper>
    </>
  );
}
