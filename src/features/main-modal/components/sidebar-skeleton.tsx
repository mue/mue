import { TAB_TYPES } from '@/features/main-modal/tab-config';

const widths: Record<string, number[]> = {
  [TAB_TYPES.SETTINGS]: [70, 90, 60, 85, 75, 80, 50, 90, 55],
  [TAB_TYPES.DISCOVER]: [40, 90, 95, 110, 85],
};

export function SidebarSkeleton({ currentTab }: { currentTab: string }) {
  return (
    <div className="flex animate-pulse flex-col gap-0.5">
      <div className="mb-2 h-9 rounded-[10px] bg-muted" />

      {(widths[currentTab] ?? []).map((width, index) => (
        <div key={index} className="flex h-9 items-center gap-3 px-2.5">
          <div className="size-[17px] rounded-[5px] bg-muted" />
          <div className="h-3 rounded-[5px] bg-muted" style={{ width }} />
        </div>
      ))}
    </div>
  );
}
