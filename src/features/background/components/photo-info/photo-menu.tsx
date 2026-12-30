import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ImageOffIcon,
  ImagesIcon,
  LinkIcon,
  MapPinIcon,
  ShareIcon,
  StarIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { setSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { download } from '@/features/background/api/shown/download';
import { hideWithUndo, photoKey } from '@/features/background/api/shown/hidden-photos';
import { linkTo, type PhotoInfo } from '@/features/background/api/shown/photo-info';
import { showNext, showPrevious } from '@/features/background/api/shown/photo-steps';
import { useFavourite } from '@/features/background/hooks/use-favourite';
import { useHasPrevious } from '@/features/background/hooks/use-has-previous';
import { ControlMenu, MenuAction } from '@/features/widgets/components/menus/control-menu';

type Props = {
  info: PhotoInfo;
  coordinates: { latitude: number; longitude: number } | null;
  onShare: () => void;
  children: ReactNode;
};

export function PhotoMenu({ info, coordinates, onShare, children }: Props) {
  const t = useT();
  const favourite = useFavourite(info);
  const previous = useHasPrevious();

  const link = linkTo(info);

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    toast(t('toasts.link_copied'));
  };

  const openMap = ({ latitude, longitude }: NonNullable<Props['coordinates']>) => {
    const url = `${OPENSTREETMAP_URL}/?mlat=${latitude}&mlon=${longitude}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const actions = (
    <>
      {!favourite.favourited && (
        <>
          {previous && (
            <MenuAction
              icon={ChevronLeftIcon}
              label={t('background.widget.menu.previous')}
              keybind="previousBackground"
              onSelect={() => void showPrevious()}
            />
          )}

          <MenuAction
            icon={previous ? ChevronRightIcon : ImagesIcon}
            label={t('background.widget.menu.next')}
            keybind="newBackground"
            onSelect={() => void showNext()}
          />
        </>
      )}

      {!favourite.hidden && (
        <MenuAction
          icon={StarIcon}
          label={favourite.label}
          keybind="favouriteBackground"
          filled={favourite.favourited}
          onSelect={favourite.toggle}
        />
      )}

      {!info.offline && (
        <>
          <MenuAction
            icon={DownloadIcon}
            label={t('background.widget.download')}
            onSelect={() => download(info)}
          />

          {link && (
            <MenuAction icon={ShareIcon} label={t('quote.widget.share')} onSelect={onShare} />
          )}

          {link?.startsWith('http') && (
            <MenuAction
              icon={LinkIcon}
              label={t('share.copy_link')}
              onSelect={() => copyLink(link)}
            />
          )}
        </>
      )}

      {coordinates && (
        <MenuAction
          icon={MapPinIcon}
          label={t('background.widget.menu.map')}
          onSelect={() => openMap(coordinates)}
        />
      )}

      {!info.offline && photoKey(info) && (
        <MenuAction
          icon={ImageOffIcon}
          label={t('background.widget.exclude.title')}
          onSelect={() => hideWithUndo(info)}
        />
      )}
    </>
  );

  return (
    <ControlMenu
      id="photo"
      name={t('widgets.editor.photo')}
      settings={{ label: t('app.tabs.settings'), path: '/settings/background/photo' }}
      setShown={(shown) => setSetting('background.photoInformation', shown)}
      actions={actions}
    >
      {children}
    </ControlMenu>
  );
}
