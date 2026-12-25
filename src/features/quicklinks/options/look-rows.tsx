import { Segmented as SegmentedButtons } from '@mue/ui/segmented';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

function GridRows() {
  const t = useT();

  const columns = t('quicklinks.settings.grid.columns');
  const rows = t('quicklinks.settings.grid.rows');

  const numbers = (values: string[]) => [
    { value: 'auto', text: t('quicklinks.settings.grid.auto') },
    ...values.map((value) => ({ value, text: value })),
  ];

  return (
    <>
      <Row title={columns}>
        <Dropdown
          label={columns}
          name="quicklinks.gridColumns"
          items={numbers(['2', '3', '4', '5', '6'])}
        />
      </Row>

      <Row title={rows}>
        <Dropdown label={rows} name="quicklinks.gridRows" items={numbers(['2', '3', '4'])} />
      </Row>
    </>
  );
}

function GroupsRow() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const grouped = useSetting('quicklinks.grouped');
  const groupStyle = useSetting('quicklinks.groupStyle');

  const title = t('quicklinks.settings.grouping.title');

  const choose = (next: 'none' | typeof groupStyle) => {
    setSetting('quicklinks.grouped', next !== 'none');

    if (next !== 'none') {
      setSetting('quicklinks.groupStyle', next);
    }
  };

  return (
    <Row title={title}>
      <SegmentedButtons
        label={title}
        value={grouped ? groupStyle : 'none'}
        onChange={choose}
        options={(['none', 'headings', 'folders'] as const).map((value) => ({
          value,
          label: t(`quicklinks.settings.group_style.options.${value}`),
        }))}
      />
    </Row>
  );
}

export function LookRows() {
  const t = useT();
  const chosen = useSetting('quicklinks.style');
  const grid = useSetting('quicklinks.layout') === 'grid';

  const style = t('quicklinks.settings.style.title');
  const layout = t('quicklinks.settings.layout_mode.title');

  return (
    <>
      <Row title={style}>
        <Dropdown
          label={style}
          name="quicklinks.style"
          items={[
            { value: 'card', text: t('quicklinks.settings.layout_mode.options.card') },
            { value: 'icon', text: t('quicklinks.settings.style.options.icon') },
            { value: 'text_only', text: t('quicklinks.settings.style.options.text_only') },
            { value: 'metro', text: t('quicklinks.settings.style.options.metro') },
            { value: 'tile', text: t('quicklinks.settings.style.options.tile') },
            { value: 'hexagon', text: t('quicklinks.settings.style.options.hexagon') },
          ]}
        />
      </Row>

      {chosen === 'icon' && (
        <SwitchRow name="quicklinks.tooltip" title={t('quicklinks.settings.tooltip')} />
      )}

      <ZoomRow name="quicklinks.zoom" />

      <Row title={layout}>
        <Segmented
          label={layout}
          name="quicklinks.layout"
          options={(['flex', 'grid', 'compact'] as const).map((value) => ({
            value,
            label: t(`quicklinks.settings.layout_mode.options.${value}`),
          }))}
        />
      </Row>

      {grid && <GridRows />}

      <GroupsRow />
    </>
  );
}
