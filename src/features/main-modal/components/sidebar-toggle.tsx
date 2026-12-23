import { FiSidebar } from 'react-icons/fi';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n/translation-context';

export function SidebarToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const label = collapsed ? t('modals.main.sidebar.expand') : t('modals.main.sidebar.collapse');

  return (
    <Hint label={label} side="right">
      <button
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-expanded={!collapsed}
        className="group/toggle flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border-0 bg-transparent p-0 text-glass-muted transition-all duration-200 outline-none hover:bg-modal-active hover:text-glass-foreground focus-visible:bg-modal-active focus-visible:shadow-[0_0_0_2px_var(--glass-foreground)] active:scale-95 active:bg-modal-active"
      >
        <FiSidebar className="w-5 shrink-0 text-[18px] text-glass-muted transition-colors duration-200 group-hover/toggle:text-glass-foreground" />
      </button>
    </Hint>
  );
}

export default SidebarToggle;
