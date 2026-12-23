import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

const SIDES = ['top', 'bottom', 'left', 'right'] as const;

export function GroupOptions() {
  const t = useT();
  const background = useSetting('group.background');
  const described = useSetting('group.description') !== '';

  const description = t('group.settings.description');
  const side = t('group.settings.description_side');
  const backgroundTitle = t('background.settings.title');
  const colour = t('group.settings.background.colour');
  const direction = t('group.settings.direction.title');

  return (
    <>
      <WidgetHeader />

      <Group>
        <Row title={description}>
          <Text label={description} name="group.description" />
        </Row>

        {described && (
          <Row title={side}>
            <Segmented
              label={side}
              name="group.descriptionSide"
              options={SIDES.map((value) => ({
                value,
                label: t(`widgets.editor.anchors.${value}`),
              }))}
            />
          </Row>
        )}

        <Row title={backgroundTitle}>
          <Segmented
            label={backgroundTitle}
            name="group.background"
            options={[
              { value: 'glass', label: t('group.settings.background.glass') },
              { value: 'colour', label: colour },
              { value: 'none', label: t('group.settings.background.none') },
            ]}
          />
        </Row>

        {background === 'colour' && (
          <Row title={colour}>
            <ColourPicker label={colour} name="group.colour" />
          </Row>
        )}

        <Row title={direction}>
          <Segmented
            label={direction}
            name="group.direction"
            options={[
              { value: 'column', label: t('group.settings.direction.column') },
              { value: 'row', label: t('group.settings.direction.row') },
            ]}
          />
        </Row>
      </Group>
    </>
  );
}
