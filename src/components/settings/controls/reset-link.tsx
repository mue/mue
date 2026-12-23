import { MdRefresh } from 'react-icons/md';
import { cn } from 'cn';
import { useT } from '@/lib/i18n/translation-context';

export function ResetLink({ onReset, className }: { onReset: () => void; className?: string }) {
  const t = useT();
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={onReset}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onReset();
        }
      }}
      className={cn(
        'flex cursor-pointer items-center gap-[5px] text-[0.75rem] font-medium tracking-[0.5px] text-brand uppercase outline-none hover:opacity-80 focus-visible:underline [&_svg]:text-[0.75rem]!',
        className,
      )}
    >
      <MdRefresh />
      {t('modals.main.settings.buttons.reset')}
    </span>
  );
}
