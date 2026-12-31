import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { InstalledPacks } from '@/features/background/options/installed-packs';
import { useInstalled } from '@/features/marketplace/library';
import { PanelFrame, type PanelProps } from '@/features/widgets/editor/panel/panel-frame';
import { PositionRows } from '@/features/widgets/editor/panel/position-rows';
import type { ControlId } from '@/features/widgets/settings';

const SETTINGS = { photo: '/settings/background/photo' };

export function ControlPanel({
  id,
  title,
  ...panel
}: PanelProps & { id: ControlId; title: string }) {
  const t = useT();
  const position = useSetting(`widgets.controls.${id}`);
  const source = useSetting('background.type');
  const packs = useInstalled().filter((item) => item.type === 'photos');

  const [page, setPage] = useState<'packs' | null>(null);

  const settings = SETTINGS[id];

  return (
    <PanelFrame
      {...panel}
      title={page ? '' : title}
      page={page}
      onBack={page ? () => setPage(null) : undefined}
    >
      {page ? (
        <InstalledPacks packs={packs} />
      ) : (
        <Group>
          <PositionRows id={id} position={position} />

          {source === 'photo_pack' && (
            <Row
              title={t('background.settings.installed_packs')}
              onClick={() => setPage('packs')}
            />
          )}

          <Row title={t('app.tabs.settings')} onClick={() => navigate(settings)} />
        </Group>
      )}
    </PanelFrame>
  );
}
