import { useT } from '@/lib/i18n/translation-context';

export function Preview({ setup }: { setup: () => void }) {
  const t = useT();
  return (
    <div className="glass absolute right-4 bottom-4 z-999 flex max-w-[250px] cursor-default flex-col gap-[15px] rounded-[12px] p-[15px] text-left">
      <span className="text-[18px] text-glass-foreground">
        {t('modals.main.settings.reminder.title')}
      </span>
      <span className="text-[14px] text-glass-muted">
        {t('modals.welcome.preview.description')}
      </span>
      <button type="button" className="glass-button gap-5 p-2.5! text-[14px]!" onClick={setup}>
        {t('modals.welcome.preview.continue')}
      </button>
    </div>
  );
}

export default Preview;
