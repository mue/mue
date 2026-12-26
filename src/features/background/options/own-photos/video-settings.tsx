import { Slider } from '@/components/settings/controls/slider';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

export function VideoSettings() {
  const t = useT();
  const muted = useSetting('background.videoMute');

  const volume = t('background.settings.source.video_volume');
  const speed = t('background.settings.source.video_speed');

  return (
    <Group>
      <SwitchRow name="background.videoLoop" title={t('background.settings.source.loop_video')} />
      <SwitchRow name="background.videoMute" title={t('background.settings.source.mute_video')} />

      {!muted && (
        <Row title={volume} reset="background.videoVolume">
          <Slider
            title={volume}
            name="background.videoVolume"
            min={5}
            max={100}
            step={5}
            unit="%"
          />
        </Row>
      )}

      <Row title={speed} reset="background.videoSpeed">
        <Slider title={speed} name="background.videoSpeed" min={25} max={200} step={25} unit="%" />
      </Row>
    </Group>
  );
}
