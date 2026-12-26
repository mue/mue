import { EyeIcon, EyeOffIcon, ImageOffIcon, ImagesIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems, panelRows } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';

import {
  describeHidden,
  showPhotosAgain,
  thumbnailUrl,
  type HiddenEntry,
} from '@/features/background/api/shown/hidden-photos';
import { backgroundState } from '@/features/background/state';
import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import { isPackEnabled, packId, packName, useLibrary } from '@/features/marketplace/library';
import { packPath } from '@/features/marketplace/pack-path';

function Thumbnail({ url, kind }: Pick<HiddenEntry, 'url' | 'kind'>) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="grid h-14 w-[84px] shrink-0 place-items-center overflow-hidden rounded-(--radius-control) bg-muted text-[20px] text-muted-foreground">
      {url && !failed ? (
        <img
          src={getProxiedImageUrl(thumbnailUrl(url))}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : kind === 'category' ? (
        <ImagesIcon />
      ) : (
        <ImageOffIcon />
      )}
    </span>
  );
}

export function HiddenPhotos() {
  const t = useT();
  const keys = useSetting('background.exclude');
  const details = useStore(backgroundState, (state) => state.hidden);

  const choosable = useLibrary((library) =>
    library.installed.find((pack) => {
      return (
        isPackEnabled(pack, library) &&
        pack.type === 'photos' &&
        pack.settings_schema?.some(({ key }) => key === 'categories')
      );
    }),
  );

  const entries = keys.map((key) => describeHidden(key, details[key])).toReversed();

  const nameOf = ({ key, kind, title }: HiddenEntry) => {
    if (kind === 'category') {
      return t('background.settings.hidden.category', { category: key });
    }

    return title || t('background.settings.hidden.unnamed');
  };

  const captionOf = ({ kind, credit, url }: HiddenEntry) => {
    if (credit) {
      return `${t('background.widget.credit')} ${credit}`;
    }

    return kind === 'photo' && !url ? t('background.settings.hidden.no_details') : null;
  };

  const showAgain = (shown: string[]) => {
    undoToast(
      t('background.settings.hidden.shown', { count: shown.length }),
      showPhotosAgain(shown),
    );
  };

  return (
    <>
      <Header title={t('background.settings.hidden.title')}>
        {entries.length > 1 && (
          <Button
            onClick={() => showAgain(keys)}
            icon={<EyeIcon />}
            label={t('background.settings.hidden.show_all')}
          />
        )}
      </Header>

      {entries.length > 0 ? (
        <ul className={panelRows}>
          {entries.map((entry) => (
            <li key={entry.key} className="flex items-center gap-3.5 px-4 py-3">
              <Thumbnail url={entry.url} kind={entry.kind} />

              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium text-foreground first-letter:uppercase">
                  {nameOf(entry)}
                </div>

                <div className="mt-0.5 truncate text-[13px] text-muted-foreground empty:hidden">
                  {captionOf(entry)}
                </div>
              </div>

              <Button
                onClick={() => showAgain([entry.key])}
                label={t('background.settings.hidden.show_again')}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          className={choosable ? undefined : emptyItems}
          icon={<EyeOffIcon />}
          title={t('background.settings.hidden.empty.title')}
          description={t('background.settings.hidden.empty.description')}
        />
      )}

      {choosable && (
        <Group>
          <Row
            title={t('background.settings.hidden.categories.title')}
            description={t('background.settings.hidden.categories.description', {
              name: packName(choosable),
            })}
            onClick={() => navigate(packPath('/settings/background/source', packId(choosable)))}
          />
        </Group>
      )}
    </>
  );
}
