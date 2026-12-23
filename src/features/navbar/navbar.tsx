import { cn } from 'cn';
import { Suspense, lazy } from 'react';

import { useSetting } from '@/lib/settings';

import { Apps } from '@/features/navbar/components/apps';
import { Maximise } from '@/features/navbar/components/maximise';
import { NavbarMenu } from '@/features/navbar/components/navbar-menu';
import { Notes } from '@/features/navbar/components/notes';
import { Refresh } from '@/features/navbar/components/refresh';
import { ControlFrame, revealArea, revealed } from '@/features/widgets/components/control-frame';
import { useEditorRoute } from '@/features/widgets/editor/route';

const Todo = lazy(() =>
  import('@/features/navbar/components/todo').then((module) => ({ default: module.Todo })),
);

export function Navbar() {
  const hover = useSetting('navbar.hover');
  const view = useSetting('navbar.maximise');
  const background = useSetting('background.enabled');
  const notes = useSetting('navbar.notes.enabled');
  const todo = useSetting('navbar.todo.enabled');
  const apps = useSetting('navbar.apps.enabled');
  const refresh = useSetting('navbar.refresh');

  const { open: editing } = useEditorRoute();

  const hidden = hover && !editing;

  return (
    <ControlFrame
      id="navbar"
      className={cn('navbar-container z-20 flex flex-col', hidden && revealArea)}
    >
      <div
        className={cn(
          'navbar flex flex-row gap-2 page-fade [&_button]:mt-0 [&_button]:cursor-pointer',
          hidden && revealed,
        )}
      >
        {view && background && (
          <NavbarMenu button="maximise">
            <Maximise />
          </NavbarMenu>
        )}

        {notes && (
          <NavbarMenu button="notes">
            <Notes />
          </NavbarMenu>
        )}

        {todo && (
          <Suspense fallback={null}>
            <NavbarMenu button="todo">
              <Todo />
            </NavbarMenu>
          </Suspense>
        )}

        {apps && (
          <NavbarMenu button="apps">
            <Apps />
          </NavbarMenu>
        )}

        {refresh && (
          <NavbarMenu button="refresh">
            <Refresh />
          </NavbarMenu>
        )}
      </div>
    </ControlFrame>
  );
}
