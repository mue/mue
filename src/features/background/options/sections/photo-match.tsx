import { useEffect, useState } from 'react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { DAY_PARTS } from '@/features/background/api/match/day-part';
import { getAllBackgrounds } from '@/features/background/api/own-photos/custom-background-db';
import { isPackActive, packId, packName, useInstalled } from '@/features/marketplace/library';

const THEMES = ['light', 'dark'] as const;

type Slots = 'dayFolders' | 'dayPacks' | 'themeFolders' | 'themePacks';
type Choice = { value: string; text: string };

type RowsProps = { byTime: boolean; byPack: boolean; all: string; choices: Choice[] };

function SlotRows({ byTime, byPack, all, choices }: RowsProps) {
  const t = useT();
  const background = useSetting('background');

  const slots: Slots = byTime
    ? byPack
      ? 'dayPacks'
      : 'dayFolders'
    : byPack
      ? 'themePacks'
      : 'themeFolders';

  const chosen: Record<string, string> = background[slots];

  return (byTime ? DAY_PARTS : THEMES).map((slot) => {
    const title = t(`background.settings.match.slots.${slot}`);
    const isKnown = choices.some(({ value }) => value === chosen[slot]);

    return (
      <Row key={`${slots}.${slot}`} title={title}>
        <Dropdown
          label={title}
          name={`background.${slots}.${slot}` as 'background.dayFolders.morning'}
          onChange={requestNewBackground}
          items={[{ value: isKnown ? '' : chosen[slot]!, text: all }, ...choices]}
        />
      </Row>
    );
  });
}

export function PhotoMatch() {
  const t = useT();
  const match = useSetting('background.match');
  const byPack = useSetting('background.type') === 'photo_pack';
  const installed = useInstalled();

  const [folders, setFolders] = useState<string[]>([]);

  const title = t('background.settings.match.title');

  const packs = installed
    .filter((pack) => pack.type === 'photos' && isPackActive(packId(pack)))
    .map((pack) => ({ value: packId(pack), text: packName(pack) }));

  useEffect(() => {
    if (byPack) {
      return;
    }

    void getAllBackgrounds().then((backgrounds) => {
      setFolders([...new Set(backgrounds.flatMap(({ folder }) => folder || []))].toSorted());
    });
  }, [byPack]);

  return (
    <>
      <Row title={title}>
        <Segmented
          name="background.match"
          label={title}
          onChange={requestNewBackground}
          options={(['none', 'time', 'theme'] as const).map((value) => ({
            value,
            label: t(`background.settings.match.options.${value}`),
          }))}
        />
      </Row>

      {match !== 'none' && (
        <SlotRows
          byTime={match === 'time'}
          byPack={byPack}
          all={t(`background.settings.match.${byPack ? 'all_packs' : 'all_images'}`)}
          choices={byPack ? packs : folders.map((folder) => ({ value: folder, text: folder }))}
        />
      )}
    </>
  );
}
