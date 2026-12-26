import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

export function DisplaySettings({ onPhoto }: { onPhoto: () => void }) {
  const t = useT();
  const fit = t('background.settings.fit.title');

  return (
    <Group title={t('background.settings.display.title')}>
      <Row title={fit}>
        <Segmented
          name="background.fit"
          label={fit}
          options={(['fill', 'fit'] as const).map((value) => ({
            value,
            label: t(`background.settings.fit.options.${value}`),
          }))}
        />
      </Row>

      <SwitchRow name="background.transition" title={t('background.settings.transition')} />
      <Row title={t('background.settings.photo.title')} onClick={onPhoto} />
    </Group>
  );
}
