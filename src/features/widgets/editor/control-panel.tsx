import { navigate } from 'wouter/use-hash-location';

import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { PanelFrame, type PanelProps } from '@/features/widgets/editor/panel-frame';
import { PositionRows } from '@/features/widgets/editor/position-rows';
import type { ControlId } from '@/features/widgets/settings';

const SETTINGS = { navbar: '/settings/navbar', photo: '/settings/background', edit: null };

export function ControlPanel({
  id,
  title,
  ...panel
}: PanelProps & { id: ControlId; title: string }) {
  const t = useT();
  const position = useSetting(`widgets.controls.${id}`);
  const settings = SETTINGS[id];

  return (
    <PanelFrame {...panel} title={title}>
      <Group>
        <PositionRows id={id} position={position} />
        {settings && <Row title={t('app.tabs.settings')} onClick={() => navigate(settings)} />}
      </Group>
    </PanelFrame>
  );
}
