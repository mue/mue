import { Suspense, lazy } from 'react';
import { MdSettings } from 'react-icons/md';
import { cn } from 'cn';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import { Apps } from '@/features/navbar/components/apps';
import { Maximise } from '@/features/navbar/components/maximise';
import { NavbarButton } from '@/features/navbar/components/navbar-button';
import { Notes } from '@/features/navbar/components/notes';
import { Refresh } from '@/features/navbar/components/refresh';

const Todo = lazy(() =>
  import('@/features/navbar/components/todo').then((module) => ({ default: module.Todo })),
);

export function Navbar({ openModal }: { openModal: (modal: string) => void }) {
  const t = useT();
  const hover = useSetting('navbarHover');
  const option = useSetting('refreshOption');
  const view = useSetting('view');
  const background = useSetting('background');
  const notes = useSetting('notesEnabled');
  const todo = useSetting('todoEnabled');
  const apps = useSetting('appsEnabled');
  const refresh = useSetting('refresh');
  const settingsLabel = t('modals.main.navbar.settings', {
    type: t(`modals.main.navbar.tooltips.refresh_${option}`),
  });

  const navbar = (
    <div className="navbar-container absolute top-4 right-4 flex flex-col">
      <div
        className={cn(
          'navbar flex flex-row gap-2.5 animate-in fade-in duration-[2s] [&_button]:mt-0 [&_button]:cursor-pointer',
          hover &&
            'invisible opacity-0 transition-[visibility,opacity] duration-200 ease-linear group-hover:visible group-hover:opacity-100',
        )}
      >
        {view && background && <Maximise />}
        {notes && <Notes />}
        {todo && (
          <Suspense fallback={null}>
            <Todo />
          </Suspense>
        )}
        {apps && <Apps />}
        {refresh && <Refresh />}
        <NavbarButton label={settingsLabel} onClick={() => openModal('mainModal')}>
          <MdSettings className="settings-icon topicons" />
        </NavbarButton>
      </div>
    </div>
  );

  return hover ? (
    <div className="navbar-hover group absolute top-0 right-0 h-[50px] w-[500px]">{navbar}</div>
  ) : (
    navbar
  );
}

export default Navbar;
