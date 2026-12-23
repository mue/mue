import { cn } from 'cn';
import { LayoutDashboardIcon, SettingsIcon } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { Apps } from '@/features/navbar/components/apps';
import { Maximise } from '@/features/navbar/components/maximise';
import { NavbarButton } from '@/features/navbar/components/navbar-button';
import { Notes } from '@/features/navbar/components/notes';
import { Refresh } from '@/features/navbar/components/refresh';
import { editorPath } from '@/features/widgets/editor/route';

const Todo = lazy(() =>
  import('@/features/navbar/components/todo').then((module) => ({ default: module.Todo })),
);

export function Navbar({ openModal }: { openModal: (modal: string) => void }) {
  const t = useT();
  const hover = useSetting('navbar.hover');
  const view = useSetting('navbar.maximise');
  const background = useSetting('background.enabled');
  const notes = useSetting('navbar.notes.enabled');
  const todo = useSetting('navbar.todo.enabled');
  const apps = useSetting('navbar.apps.enabled');
  const refresh = useSetting('navbar.refresh');

  const settingsLabel = t('app.tabs.settings');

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

        <NavbarButton label={t('widgets.editor.title')} onClick={() => navigate(editorPath())}>
          <LayoutDashboardIcon className="topicons" />
        </NavbarButton>

        <NavbarButton label={settingsLabel} onClick={() => openModal('mainModal')}>
          <SettingsIcon className="settings-icon topicons" />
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
