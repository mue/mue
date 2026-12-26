import {
  DownloadIcon,
  ImageOffIcon,
  ImagesIcon,
  LinkIcon,
  MapPinIcon,
  ShareIcon,
  StarIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { setSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { hideWithUndo, photoKey } from '@/features/background/api/shown/hidden-photos';
import { useFavourite } from '@/features/background/components/photo-info/favourite';
import { download } from '@/features/background/components/photo-info/photo-actions';
import { linkTo, type Info } from '@/features/background/components/photo-info/photo-info';
import { ControlMenu, MenuAction } from '@/features/widgets/components/menus/control-menu';

type Props = {
  info: Info;
  coordinates: { latitude: number; longitude: number } | null;
  onShare: () => void;
  children: ReactNode;
};

export function PhotoMenu({ info, coordinates, onShare, children }: Props) {
  const t = useT();
  const favourite = useFavourite(info);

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
        <MenuAction
          icon={ImagesIcon}
          label={t('background.widget.menu.next')}
          keybind="newBackground"
          onSelect={requestNewBackground}
        />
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
