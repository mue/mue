import { Segmented } from '@/components/settings/controls/segmented';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

export function ShowRow({ type }: { type: 'notes' | 'todo' | 'quicklinks' }) {
  const t = useT();
  const show = useSetting(`${type}.show`);
  const title = t('quicklinks.settings.show.title');

  return (
    <>
      <Row title={title}>
        <Segmented
          label={title}
          name={`${type}.show`}
          options={(['page', 'button'] as const).map((value) => ({
            value,
            label: t(`quicklinks.settings.show.options.${value}`),
          }))}
        />
      </Row>

      {show === 'button' && (
        <SwitchRow name={`${type}.hover`} title={t('widgets.settings.hover')} />
      )}
    </>
  );
}
