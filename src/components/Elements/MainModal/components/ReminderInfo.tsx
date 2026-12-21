import { MdClose, MdRefresh } from 'react-icons/md';
import { useT } from 'contexts';

export function ReminderInfo({ visible, onHide }: { visible: boolean; onHide: () => void }) {
  const t = useT();
  if (!visible) return null;

  return (
    <div className="flex shrink-0 flex-row items-center gap-3 border-0 border-b border-solid border-modal-active bg-modal-secondary px-4 py-2.5">
      <span className="text-[24px] font-semibold whitespace-nowrap text-glass-foreground">
        {t('modals.main.settings.reminder.title')}
      </span>
      <span className="flex-1 font-[family-name:Inter,sans-serif]! text-[16px] text-glass-muted opacity-70">
        {t('modals.main.settings.reminder.message')}
      </span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="flex shrink-0 cursor-pointer items-center gap-2 rounded-[12px] border border-solid border-modal-active bg-modal px-3.5 py-2 font-[inherit] text-[0.875rem] text-glass-foreground outline-none transition-all duration-500 hover:bg-modal-active focus:bg-modal-active focus:shadow-[0_0_0_1px_var(--glass-foreground)] active:bg-modal-active [&_svg]:text-[1rem]"
      >
        <MdRefresh />
        {t('modals.main.error_boundary.refresh')}
      </button>
      <button
        type="button"
        onClick={onHide}
        aria-label={t('modals.main.settings.reminder.title')}
        className="flex shrink-0 cursor-pointer items-center border-0 bg-transparent p-2 text-[32px] text-glass-foreground opacity-60 hover:opacity-100"
      >
        <MdClose />
      </button>
    </div>
  );
}

export default ReminderInfo;
