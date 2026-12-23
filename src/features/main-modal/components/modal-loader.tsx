import { cn } from 'cn';

import { lateFade } from '@/components/classes';

import { SidebarSkeleton } from '@/features/main-modal/components/sidebar-skeleton';
import { TAB_TYPES } from '@/features/main-modal/tab-config';
import { SettingsLoader } from '@/features/settings/settings-loader';

export function ModalLoader({ currentTab }: { currentTab: string }) {
  return (
    <div className={cn('flex min-h-full w-full', lateFade)}>
      {currentTab !== TAB_TYPES.LIBRARY && (
        <div className="modalSidebar box-border h-full w-[230px] shrink-0 border-0 border-e border-solid border-border p-3">
          <SidebarSkeleton currentTab={currentTab} />
        </div>
      )}

      <div className="modalTabContent flex min-w-0 flex-1 flex-col px-8 pt-6 pb-8">
        {currentTab === TAB_TYPES.SETTINGS && <SettingsLoader />}
      </div>
    </div>
  );
}
