import { useStore } from 'zustand';

import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { PhotoInfo } from '@/features/background/api/shown/photo-info';
import {
  photoCard,
  photoZoom,
  usePhotoLayout,
  usePhotoLook,
} from '@/features/background/components/photo-info/photo-look';
import { PhotoSummary, PhotoText } from '@/features/background/components/photo-info/photo-summary';
import { PhotoStage } from '@/features/background/components/preview/photo-stage';
import { shownBackground } from '@/features/background/state';

function Preview() {
  const t = useT();
  const shown = useStore(shownBackground, (state) => state.data?.photoInfo);
  const enabled = useSetting('background.photoInformation');
  const zoom = useSetting('photoInfo.zoom');
  const layout = usePhotoLayout();
  const look = usePhotoLook();

  const info: PhotoInfo = shown?.credit ? shown : { credit: t('app.name') };

  return (
    <PhotoStage>
      {enabled && (
        <div data-photo-preview inert style={look} className="absolute start-4 bottom-4">
          {layout === 'text' ? (
            <PhotoText info={info} />
          ) : (
            <div className={photoCard} style={photoZoom(zoom)}>
              <PhotoSummary info={info} />
            </div>
          )}
        </div>
      )}
    </PhotoStage>
  );
}

export function PhotoSettings() {
  const t = useT();
  const legacy = useSetting('app.widgetStyle') === 'legacy';
  const map = useSetting('background.photoMap');
  const text = usePhotoLayout() === 'text';

  const layout = t('background.settings.photo.layout.title');

  return (
    <>
      <Header title={t('background.settings.photo.title')} />

      <Preview />

      <Group>
        <SwitchRow name="background.photoInformation" title={t('background.settings.photo.show')} />
      </Group>

      <PreferencesWrapper setting="background.photoInformation">
        <Group>
          {!legacy && (
            <Row title={layout}>
              <Segmented
                name="photoInfo.layout"
                label={layout}
                options={(['card', 'compact', 'text'] as const).map((value) => ({
                  value,
                  label: t(`background.settings.photo.layout.options.${value}`),
                }))}
              />
            </Row>
          )}

          {!text && (
            <>
              <SwitchRow name="photoInfo.title" title={t('background.settings.photo.heading')} />
              <SwitchRow name="background.photoMap" title={t('background.settings.show_map')} />

              <SwitchRow
                name="background.mapCrosshair"
                title={t('background.settings.map_crosshair')}
                disabled={!map}
              />
            </>
          )}

          <ZoomRow name="photoInfo.zoom" />
        </Group>

        <WidgetAppearance widget="photoInfo" boxed={!text} />
      </PreferencesWrapper>
    </>
  );
}
