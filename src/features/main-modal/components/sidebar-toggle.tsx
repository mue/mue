import { PanelLeftIcon } from 'lucide-react';

import { closeButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

export function SidebarToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const label = collapsed ? t('app.sidebar.expand') : t('app.sidebar.collapse');

  return (
    <Hint label={label} side="right">
      <button
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-expanded={!collapsed}
        className={closeButton}
      >
        <PanelLeftIcon />
      </button>
    </Hint>
  );
}
