import { cn } from 'cn';
import { SettingsIcon } from 'lucide-react';
import { Suspense, lazy } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { Apps } from '@/features/navbar/components/apps';
import { Maximise } from '@/features/navbar/components/maximise';
import { NavbarButton } from '@/features/navbar/components/navbar-button';
import { Notes } from '@/features/navbar/components/notes';
import { Refresh } from '@/features/navbar/components/refresh';
import { ControlFrame, revealArea, revealed } from '@/features/widgets/components/control-frame';
import { useEditorRoute } from '@/features/widgets/editor/route';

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

  const { open: editing } = useEditorRoute();

  const settingsLabel = t('app.tabs.settings');
  const hidden = hover && !editing;

  return (
    <ControlFrame
      id="navbar"
      className={cn('navbar-container z-20 flex flex-col', hidden && revealArea)}
    >
      <div
        className={cn(
          'navbar flex flex-row gap-2.5 animate-in fade-in duration-[2s] [&_button]:mt-0 [&_button]:cursor-pointer',
          hidden && revealed,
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
          <SettingsIcon className="settings-icon topicons" />
        </NavbarButton>
      </div>
    </ControlFrame>
  );
}
