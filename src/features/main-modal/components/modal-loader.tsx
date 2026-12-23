import { emptyItems, emptyMessage, subtitleStyle } from '@/components/classes';
import { useT } from '@/lib/i18n';

import { SidebarSkeleton } from '@/features/main-modal/components/sidebar-skeleton';
import { TAB_TYPES } from '@/features/main-modal/tab-config';

export function ModalLoader({ currentTab }: { currentTab: string }) {
  const t = useT();

  return (
    <div className="flex min-h-full w-full">
      {currentTab !== TAB_TYPES.LIBRARY && (
        <div className="modalSidebar box-border h-full w-[230px] shrink-0 border-0 border-e border-solid border-border p-3">
          <SidebarSkeleton currentTab={currentTab} />
        </div>
      )}

      <div className="modalTabContent flex min-w-0 flex-1 flex-col px-8 pt-6 pb-8">
        <div className={emptyItems}>
          <div className={emptyMessage}>
            <div className="flex flex-col items-center gap-[15px]">
              <div className="spinner" />
              <span className={subtitleStyle}>{t('app.loading')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
