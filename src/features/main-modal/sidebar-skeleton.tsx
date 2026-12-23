import { Fragment } from 'react';
import { TAB_TYPES } from '@/features/main-modal/tab-config';

const layouts: Record<string, { widths: number[]; dividers: number[]; search: boolean }> = {
  [TAB_TYPES.SETTINGS]: {
    widths: [80, 100, 70, 90, 85, 75, 80, 95, 90, 75, 85, 90, 85, 80, 70, 95],
    dividers: [10, 12],
    search: true,
  },
  [TAB_TYPES.DISCOVER]: { widths: [60, 95, 95, 110, 90], dividers: [0], search: false },
};

export function SidebarSkeleton({ currentTab = TAB_TYPES.SETTINGS }: { currentTab?: string }) {
  const layout =
    currentTab === TAB_TYPES.LIBRARY ? null : (layouts[currentTab] ?? layouts[TAB_TYPES.SETTINGS]!);
  if (!layout) return null;

  return (
    <div className="px-[0.2rem] py-2">
      <div className="mb-2 flex flex-row-reverse items-center justify-between gap-2">
        <div className="size-8 shrink-0 rounded-[8px] bg-modal-active" />
        {layout.search && <div className="h-[38px] flex-1 rounded-[10px] bg-modal-active" />}
      </div>
      {layout.widths.map((width, index) => (
        <Fragment key={index}>
          <div className="pointer-events-none m-[0.2rem] flex items-center p-2">
            <div className="mx-5 size-[17px] shrink-0 rounded-[6px] bg-modal-active" />
            <div className="h-[18px] rounded-[6px] bg-modal-active" style={{ width }} />
          </div>
          {layout.dividers.includes(index) && (
            <hr className="mx-7 my-2 h-px border-0 bg-[linear-gradient(90deg,transparent_0%,var(--modal-active)_20%,var(--modal-active)_80%,transparent_100%)] opacity-60" />
          )}
        </Fragment>
      ))}
    </div>
  );
}

export default SidebarSkeleton;
