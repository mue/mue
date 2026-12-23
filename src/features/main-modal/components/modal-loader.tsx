import { useT } from '@/lib/i18n/translation-context';
import { SidebarSkeleton } from '@/features/main-modal/components/sidebar-skeleton';
import { emptyItems, emptyMessage, subtitleStyle } from '@/components/classes';

export function ModalLoader({ currentTab }: { currentTab: string }) {
  const t = useT();

  return (
    <div className="flex min-h-full w-full">
      <div className="modalSidebar relative m-0 h-full min-w-[250px] shrink-0 overflow-x-hidden overflow-y-auto rounded-s-[12px] bg-modal px-2 py-3">
        <SidebarSkeleton currentTab={currentTab} />
      </div>
      <div className="modalTabContent mb-0 flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto rounded-[12px] bg-background px-8 pt-4 pb-8 [&_hr]:w-full [&_hr]:bg-[rgb(196_196_196/74%)] [&_hr]:outline-none">
        <div className={emptyItems}>
          <div className={emptyMessage}>
            <div className="flex flex-col items-center gap-[15px]">
              <div className="spinner" />
              <span className={subtitleStyle}>{t('modals.main.loading')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ModalLoader;
