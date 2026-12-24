import { cn } from 'cn';
import type { CSSProperties } from 'react';

import { Hint } from '@/components/ui/hint';
import { SmartIcon } from '@/components/ui/smart-icon';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { useLinks } from '@/features/quicklinks/api/use-links';
import { DOCK_ICON, growNear, settle } from '@/features/quicklinks/components/dock';
import { Folder } from '@/features/quicklinks/components/folder';

type Link = { key: string; name: string; url: string; groupId?: string };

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
    'data-part': 'link',
    ...(newTab && { target: '_blank', rel: 'noopener noreferrer' }),
  };

  if (style === 'text_only') {
    return (
      <div className="inline-flex items-center align-middle">
        <a
          {...props}
          className="quicklinkstext text-[0.8em] leading-normal text-inherit no-underline hover:underline"
        >
          {item.name}
        </a>
      </div>
    );
  }

  if (style === 'metro') {
    return (
      <a
        {...props}
        className="quickLinksMetro glass flex min-w-[100px] flex-col items-center gap-2.5 px-10 py-5 text-left no-underline transition-all duration-800 glass-hover [&_img]:w-auto [&_img]:self-center"
      >
        <SmartIcon item={item} size={size} />
        <span data-part="name" className="subtitle text-glass-muted">
          {item.name}
        </span>
      </a>
    );
  }

  if (style === 'tile' || style === 'hexagon') {
    return (
      <a
        {...props}
        className={cn(
          'quickLinksTile glass box-border flex flex-col items-center justify-center gap-1.5 p-2 text-center no-underline transition-colors duration-200 glass-hover focus-visible:ring-2 focus-visible:ring-current',
          style === 'hexagon' &&
            'rounded-none! [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]',
        )}
        style={{ width: size * 3.4, height: size * (style === 'hexagon' ? 3.9 : 3.4) }}
      >
        <SmartIcon item={item} size={size} />

        <span
          data-part="name"
          className="line-clamp-1 max-w-full px-1 leading-[1.3] break-all text-glass-foreground"
        >
          {item.name}
        </span>
      </a>
    );
  }

  if (style === 'card') {
    return (
      <div className="flex items-start justify-center">
        <a
          {...props}
          className="quickLinksCard group group/link flex flex-col items-center justify-start gap-1.5 rounded-[12px] p-[5px] text-inherit no-underline transition-all duration-200 hover:bg-white/20"
        >
          <div>
            {' '}
            <div data-dock className={DOCK_ICON}>
              <div className="flex size-[50px] items-center justify-center rounded-[14px] bg-modal transition-colors duration-200 group-hover:bg-modal-active [&_img]:w-8 [&_img]:object-contain">
                <SmartIcon item={item} size={size} />
              </div>
            </div>
          </div>

          <span
            data-part="name"
            className="line-clamp-2 max-w-[76px] overflow-hidden text-center leading-[1.2] text-ellipsis break-words text-inherit [text-shadow:0_0_10px_rgb(0_0_0/30%)]"
          >
            {item.name}
          </span>
        </a>
      </div>
    );
  }

  const link = (
    <a
      {...props}
      aria-label={item.name || item.url}
      className="group/link -m-[5px] inline-flex contain-layout rounded-[8px] p-[5px] text-inherit focus-visible:ring-2 focus-visible:ring-current"
    >
      <span data-dock className={DOCK_ICON}>
        <SmartIcon item={item} size={size} />
      </span>
    </a>
  );

  return (
    <div className={cn('text-center', !tooltip && 'inline-block')}>
      {tooltip ? <Hint label={item.name}>{link}</Hint> : link}
    </div>
  );
}

export function LinkList({ popup = false }: { popup?: boolean }) {
  const t = useT();
  const { links, groups, allow } = useLinks();
  const items = links as Link[];
  const layout = useSetting('quicklinks.layout');
  const gridColumns = useSetting('quicklinks.gridColumns');
  const gridRows = useSetting('quicklinks.gridRows');
  const inGroups = useSetting('quicklinks.grouped');
  const groupStyle = useSetting('quicklinks.groupStyle');
  const style = useSetting('quicklinks.style');
  const zoom = useSetting('quicklinks.zoom');
  const newTab = useSetting('quicklinks.newTab');
  const tooltip = useSetting('quicklinks.tooltip');

  const size = 30 * (zoom / 100);
  const touching = style === 'icon' && !tooltip;

  const arrangement = cn(
    layouts[layout] ?? layouts.flex,
    layout === 'grid' && columns[gridColumns],
    layout === 'grid' && rows[gridRows],
  );

  const sizes = {
    '--quicklink-text': `${14 * (zoom / 100)}px`,
    '--quicklink-icon': `${size}px`,
  } as CSSProperties;

  if (allow) {
    return (
      <button type="button" onClick={allow} className="glass-button text-[14px]!">
        {t('quicklinks.widget.allow')}
      </button>
    );
  }

  if (!items.length) {
    return null;
  }

  const link = (item: Link, key: string) => {
    return (
      <QuickLink
        key={key}
        item={item}
        style={style}
        size={size}
        newTab={newTab}
        tooltip={tooltip}
      />
    );
  };

  const grouped = inGroups ? (
    <>
      {items
        .filter((item) => !item.groupId)
        .map((item, index) => link(item, `quicklink-${item.key}-${index}`))}

      {groups.map((group) => {
        const members = items.filter((item) => item.groupId === group.id);

        if (!members.length) {
          return null;
        }

        if (groupStyle === 'folders') {
          return (
            <Folder key={group.id} name={group.name} items={members} size={size}>
              <div className={arrangement} style={sizes}>
                {members.map((item, index) =>
                  link(item, `quicklink-${item.key}-${group.id}-${index}`),
                )}
              </div>
            </Folder>
          );
        }

        return (
          <div key={group.id} data-part="group" className="col-span-full mt-4 first:mt-0">
            <div className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg bg-current/5 px-3 py-2 select-none">
              {typeof group.icon === 'string' && <span className="text-[20px]">{group.icon}</span>}

              <span className="flex-1 text-[16px] font-semibold opacity-90">{group.name}</span>
              <span className="text-[14px] opacity-50">{members.length}</span>
            </div>

            <div
              className={cn(
                popup ? arrangement : 'contents',
                !popup && touching && '[&_a]:mx-0 [&_a]:px-0',
              )}
            >
              {members.map((item, index) =>
                link(item, `quicklink-${item.key}-${group.id}-${index}`),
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
      onPointerMove={growNear}
      onPointerLeave={settle}
      data-part="links"
      className={cn(
        'quicklinkscontainer z-1 box-border max-w-full overflow-x-visible rounded-[12px]',
        !popup && 'px-[25px]',
        arrangement,
        '[&_span]:text-(length:--quicklink-text)!',
        style !== 'text_only' && '[&_img]:h-(--quicklink-icon)!',
      )}
      style={sizes}
    >
      {grouped}
    </div>
  );
}
