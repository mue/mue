import type { CSSProperties } from 'react';
import { cn } from 'cn';
import { SmartIcon } from 'components/Elements/SmartIcon';
import { useSetting } from 'lib/settings';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type Link = { key: string; name: string; url: string; groupId?: string };
type Group = { key: string; name: string; icon?: string };
type Config = {
  layoutMode?: string;
  gridColumns?: string | number;
  gridRows?: string | number;
  groupingEnabled?: boolean;
  showGroupHeaders?: boolean;
};

const layouts: Record<string, string> = {
  grid: 'grid justify-center gap-4',
  flex: 'flex flex-wrap place-content-center gap-3',
  compact: 'mx-auto flex max-w-[400px] flex-col gap-1',
};

const columns: Record<string, string> = {
  auto: 'grid-cols-[repeat(auto-fit,minmax(80px,120px))]',
  '2': 'grid-cols-2',
  '3': 'grid-cols-3',
  '4': 'grid-cols-4',
  '5': 'grid-cols-5',
  '6': 'grid-cols-6',
};

const rows: Record<string, string> = {
  auto: 'auto-rows-auto',
  '2': 'grid-flow-col grid-rows-2',
  '3': 'grid-flow-col grid-rows-3',
  '4': 'grid-flow-col grid-rows-4',
};

function QuickLink({
  item,
  style,
  size,
  newTab,
  tooltip,
}: {
  item: Link;
  style: string;
  size: number;
  newTab: boolean;
  tooltip: boolean;
}) {
  const props = {
    href: item.url,
    draggable: false,
    ...(newTab && { target: '_blank', rel: 'noopener noreferrer' }),
  };

  if (style === 'text_only') {
    return (
      <a
        {...props}
        className="quicklinkstext inline-flex items-center align-middle text-[0.8em] leading-normal text-white no-underline hover:underline"
      >
        {item.name}
      </a>
    );
  }

  if (style === 'metro') {
    return (
      <a
        {...props}
        className="quickLinksMetro glass flex min-w-[100px] flex-col items-center gap-2.5 px-10 py-5 text-left no-underline transition-all duration-800 hover:bg-glass-button-hover! [&_img]:w-auto [&_img]:self-center"
      >
        <SmartIcon item={item} size={size} fallbackChain={undefined} />
        <span className="subtitle text-glass-muted">{item.name}</span>
      </a>
    );
  }

  if (style === 'card') {
    return (
      <a
        {...props}
        className="quickLinksCard group flex flex-col items-center justify-start gap-1.5 rounded-[12px] p-[5px] no-underline transition-all duration-200 hover:bg-white/20"
      >
        <div className="flex size-[50px] items-center justify-center rounded-[14px] bg-modal transition-all duration-200 group-hover:scale-110 group-hover:bg-modal-active [&_img]:w-8 [&_img]:object-contain">
          <SmartIcon item={item} size={size} fallbackChain={undefined} />
        </div>
        <span className="line-clamp-2 max-w-[76px] overflow-hidden text-center leading-[1.2] text-ellipsis break-words text-glass-foreground [text-shadow:0_0_10px_rgb(0_0_0/30%)]">
          {item.name}
        </span>
      </a>
    );
  }

  const link = (
    <a {...props}>
      <SmartIcon item={item} size={size} fallbackChain={undefined} />
    </a>
  );

  return tooltip ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="relative grid">{link}</div>
      </TooltipTrigger>
      <TooltipContent>{item.name}</TooltipContent>
    </Tooltip>
  ) : (
    link
  );
}

export function QuickLinks() {
  const items = useSetting('quicklinks') as Link[];
  const groups = useSetting('quicklinks_groups') as Group[];
  const config = useSetting('quicklinks_config') as Config;
  const style = useSetting('quickLinksStyle');
  const zoom = useSetting('zoomQuicklinks');
  const newTab = useSetting('quicklinksnewtab');
  const tooltip = useSetting('quicklinkstooltip');

  const layout = config.layoutMode || 'flex';
  const size = 30 * (zoom / 100);
  const link = (item: Link, key: string) => (
    <QuickLink key={key} item={item} style={style} size={size} newTab={newTab} tooltip={tooltip} />
  );

  const grouped = config.groupingEnabled ? (
    <>
      {items
        .filter((item) => !item.groupId)
        .map((item, index) => link(item, `quicklink-${item.key}-${index}`))}
      {groups.map((group) => {
        const members = items.filter((item) => item.groupId === group.key);
        if (!members.length) return null;
        return (
          <div key={group.key} className="col-span-full mt-4 first:mt-0">
            {config.showGroupHeaders !== false && (
              <div className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg bg-white/5 px-3 py-2 select-none">
                {group.icon && <span className="text-[20px]">{group.icon}</span>}
                <span className="flex-1 text-[16px] font-semibold text-white/90">{group.name}</span>
                <span className="text-[14px] text-white/50">{members.length}</span>
              </div>
            )}
            <div className="contents">
              {members.map((item, index) =>
                link(item, `quicklink-${item.key}-${group.key}-${index}`),
              )}
            </div>
          </div>
        );
      })}
    </>
  ) : (
    items.map((item, index) => link(item, `quicklink-${item.key}-${index}`))
  );

  return (
    <div
      className={cn(
        'quicklinkscontainer z-1 box-border max-w-full overflow-x-visible rounded-[12px] px-[25px]',
        layouts[layout] ?? layouts.flex,
        layout === 'grid' && columns[String(config.gridColumns ?? 'auto')],
        layout === 'grid' && rows[String(config.gridRows ?? 'auto')],
        '[&_span]:text-(length:--quicklink-text)!',
        style !== 'text_only' && '[&_img]:h-(--quicklink-icon)!',
      )}
      style={
        {
          '--quicklink-text': `${14 * (zoom / 100)}px`,
          '--quicklink-icon': `${size}px`,
        } as CSSProperties
      }
    >
      {grouped}
    </div>
  );
}

export default QuickLinks;
