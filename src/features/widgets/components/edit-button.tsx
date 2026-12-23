import { cn } from 'cn';
import { LayoutDashboardIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { NavbarButton } from '@/features/navbar/components/navbar-button';
import { ControlFrame, revealArea, revealed } from '@/features/widgets/components/control-frame';
import { editorPath, useEditorRoute } from '@/features/widgets/editor/route';

export function EditButton() {
  const t = useT();
  const hover = useSetting('navbar.hover');
  const { open: editing } = useEditorRoute();

  const hidden = hover && !editing;

  return (
    <ControlFrame id="edit" className={cn('z-10', hidden && revealArea)}>
      <div className={cn('animate-in fade-in duration-[2s]', hidden && revealed)}>
        <NavbarButton label={t('widgets.editor.title')} onClick={() => navigate(editorPath())}>
          <LayoutDashboardIcon className="topicons" />
        </NavbarButton>
      </div>
    </ControlFrame>
  );
}
