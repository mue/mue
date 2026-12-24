import { useEffect, useState } from 'react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';
import { DAY_PARTS } from '@/utils/day-part';

import { getAllBackgroundsWithMetadata } from '@/features/background/api/custom-background-db';

export function DayPhotos() {
  const t = useT();
  const enabled = useSetting('background.dayPhotos');

  const [folders, setFolders] = useState<string[]>([]);

  useEffect(() => {
    void getAllBackgroundsWithMetadata().then((backgrounds) => {
      setFolders([...new Set(backgrounds.flatMap(({ folder }) => folder || []))].toSorted());
    });
  }, []);

  return (
    <>
      <SwitchRow
        name="background.dayPhotos"
        title={t('background.settings.day_photos.title')}
        description={t('background.settings.day_photos.description')}
        onChange={requestNewBackground}
      />

      {enabled &&
        DAY_PARTS.map((part) => {
          const title = t(`background.settings.day_photos.${part}`);

          return (
            <Row key={part} title={title}>
              <Dropdown
                label={title}
                name={`background.dayFolders.${part}`}
                onChange={requestNewBackground}
                items={[
                  { value: '', text: t('background.settings.day_photos.all') },
                  ...folders.map((folder) => ({ value: folder, text: folder })),
                ]}
              />
            </Row>
          );
        })}
    </>
  );
}
