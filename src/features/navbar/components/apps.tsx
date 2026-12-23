import { MdOutlineApps, MdPlaylistRemove } from 'react-icons/md';
import { SmartIcon } from '@/components/ui/smart-icon';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import { Hint } from '@/components/ui/hint';
import { NavbarPopup, PopupTitle } from '@/features/navbar/components/navbar-popup';
import { emptyNewMessage } from '@/components/classes';

type AppLink = { name: string; url: string };

export function Apps() {
  const t = useT();
  const apps = useSetting('applinks') as AppLink[];
  const pinned = useSetting('appsPinned');

  return (
    <NavbarPopup icon={MdOutlineApps} label={t('widgets.navbar.apps.title')} pinned={pinned}>
      <div className="flex w-[223px] flex-col gap-[15px]">
        <PopupTitle icon={MdOutlineApps}>{t('widgets.navbar.apps.title')}</PopupTitle>
      </div>
      {apps.length > 0 ? (
        <div className="grid max-h-[35rem] auto-rows-[100px] grid-cols-[repeat(3,auto)] place-items-center gap-2.5 overflow-y-auto rounded-[0.8em] bg-modal-secondary p-[1.2em]">
          {apps.map((app, index) => {
            const [first, ...rest] = app.name.split(' ');
            return (
              <Hint key={index} label={first ?? ''} subtitle={rest.join(' ')}>
                <a
                  href={app.url}
                  className="group inline-flex h-[4.7rem] w-20 cursor-pointer flex-col items-center justify-center rounded-[0.8em] p-2.5 text-glass-foreground no-underline transition-all duration-500 hover:h-max hover:bg-modal-active [&_img]:rounded-[0.6rem]"
                >
                  <SmartIcon item={app} size={40} />
                  <span className="mt-2.5 inline-block w-full overflow-hidden text-center text-ellipsis whitespace-nowrap group-hover:whitespace-normal">
                    {app.name}
                  </span>
                </a>
              </Hint>
            );
          })}
        </div>
      ) : (
        <div className="grid h-[200px] place-items-center">
          <div className={emptyNewMessage}>
            <MdPlaylistRemove />
            <span className="title">{t('widgets.navbar.apps.no_apps')}</span>
          </div>
        </div>
      )}
    </NavbarPopup>
  );
}
