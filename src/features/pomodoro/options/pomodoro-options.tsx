import { Slider } from '@/components/settings/controls/slider';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';

import { Pomodoro } from '@/features/pomodoro/pomodoro';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

function Lengths({ count }: { count?: number }) {
  const t = useT();

  const lengths = [
    { path: 'pomodoro.work', title: t('pomodoro.settings.work'), max: 120 },
    { path: 'pomodoro.shortBreak', title: t('pomodoro.settings.short_break'), max: 60 },
    { path: 'pomodoro.longBreak', title: t('pomodoro.settings.long_break'), max: 60 },
  ] as const;

  return lengths.slice(0, count).map(({ path, title, max }) => (
    <Row key={path} title={title} reset={path}>
      <Slider name={path} title={title} min={1} max={max} unit="min" />
    </Row>
  ));
}

export function PomodoroQuick() {
  const t = useT();

  return (
    <>
      <Lengths count={2} />
      <SwitchRow name="pomodoro.sound" title={t('pomodoro.settings.sound.title')} />
    </>
  );
}

export function PomodoroOptions() {
  const t = useT();

  const name = t('embed.settings.name');

  const rounds = t('pomodoro.settings.rounds.title');

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="pomodoro.enabled">
        <Pomodoro preview />
      </WidgetPreview>

      <PreferencesWrapper setting="pomodoro.enabled">
        <Group>
          <Lengths />

          <Row
            title={rounds}
            description={t('pomodoro.settings.rounds.description')}
            reset="pomodoro.rounds"
          >
            <Slider name="pomodoro.rounds" title={rounds} min={1} max={10} />
          </Row>
        </Group>

        <Group>
          <SwitchRow
            name="pomodoro.autoStart"
            title={t('pomodoro.settings.auto_start.title')}
            description={t('pomodoro.settings.auto_start.description')}
          />

          <SwitchRow
            name="pomodoro.sound"
            title={t('pomodoro.settings.sound.title')}
            description={t('pomodoro.settings.sound.description')}
          />
        </Group>

        <Group title={t('common.appearance.title')}>
          <Row title={name}>
            <Text label={name} name="pomodoro.name" placeholder={t('pomodoro.settings.title')} />
          </Row>

          <ZoomRow name="pomodoro.zoom" />
        </Group>

        <WidgetAppearance widget="pomodoro" />
      </PreferencesWrapper>
    </>
  );
}
