import ColorPicker from 'react-best-gradient-color-picker';

import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

export function ColourSettings() {
  const t = useT();
  const colour = useSetting('background.colour');

  return (
    <Group>
      <Row stacked title={t('background.settings.source.custom_colour')} reset="background.colour">
        <ColorPicker
          value={colour}
          onChange={(value: string) => setSetting('background.colour', value)}
          hideEyeDrop
          hideColorGuide
          hidePresets
          hideAdvancedSliders={false}
          hideColorTypeBtns={false}
          hideInputType={false}
          height={147}
        />
      </Row>
    </Group>
  );
}
