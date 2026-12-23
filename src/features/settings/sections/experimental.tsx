import { toast } from 'sonner';

import { Slider } from '@/components/settings/controls/slider';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { flushStorage, resetStorage } from '@/lib/storage/persisted';

export function ExperimentalOptions() {
  const t = useT();

  const timeout = t('settings.experimental.debug_timeout');
  const normal = t('settings.experimental.toast.normal');
  const achievement = t('settings.experimental.toast.achievement');
  const success = t('settings.experimental.toast.success');
  const clear = t('settings.experimental.clear_storage');

  return (
    <>
      <Header
        title={t('settings.experimental.title')}
        description={t('settings.experimental.warning')}
      />

      <Group title={t('settings.experimental.developer')}>
        <SwitchRow
          name="experimental.debug"
          title={t('settings.experimental.debug_hotkey')}
          element=".other"
        />

        <Row title={timeout} reset="experimental.debugTimeout">
          <Slider
            title={timeout}
            name="experimental.debugTimeout"
            min={0}
            max={5000}
            step={100}
            unit="ms"
            element=".other"
          />
        </Row>

        <Row title={normal} onClick={() => toast(success)} />
        <Row title={achievement} onClick={() => toast.success(success)} />
      </Group>

      <Group title={t('settings.experimental.data')}>
        <Row title={clear}>
          <Button
            type="destructive"
            onClick={async () => {
              resetStorage();
              await flushStorage();
              window.location.reload();
            }}
            label={clear}
          />
        </Row>
      </Group>
    </>
  );
}
