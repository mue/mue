import { useT } from 'contexts';
import { SidebarSkeleton } from './SidebarSkeleton';

export function ModalLoader({ currentTab }: { currentTab: string }) {
  const t = useT();

  return (
    <div className="flex min-h-full w-full">
      <div className="modalSidebar relative m-0 h-full min-w-[250px] shrink-0 overflow-x-hidden overflow-y-auto rounded-s-[12px] bg-modal px-2 py-3">
        <SidebarSkeleton currentTab={currentTab} />
      </div>
      <div className="modalTabContent">
        <div className="emptyItems">
          <div className="emptyMessage">
            <div className="loaderHolder">
              <div id="loader"></div>
              <span className="subtitle">{t('modals.main.loading')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ModalLoader;
