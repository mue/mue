import { cn } from 'cn';
import { LayoutGridIcon, PlusIcon } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { nextLink } from '@/features/quicklinks/api/links/next-link';
import { useLinks } from '@/features/quicklinks/api/links/use-links';
import { LinkList } from '@/features/quicklinks/components/link-list';
import { postEvent } from '@/features/stats/api/stats';
import { ButtonPopup, PopupPin } from '@/features/widgets/components/popup/button-popup';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';

const isRtl = () => document.documentElement.dir === 'rtl';

function moveBetweenLinks(event: KeyboardEvent<HTMLDivElement>) {
  const { key, currentTarget } = event;
  const active = document.activeElement as HTMLElement;
  const targets = [...currentTarget.querySelectorAll<HTMLElement>('a')];

  const next = nextLink(
    targets.map((target) => target.getBoundingClientRect()),
    targets.indexOf(active),
    key,
    isRtl(),
  );

  if (next !== null) {
    event.preventDefault();
    targets[next]?.focus();
  }
}

export function LinksPopup() {
  const t = useT();
  const id = useWidgetScope() ?? 'quicklinks';
  const nameOf = useWidgetNames();
  const { setSetting } = useSettingActions();

  const source = useSetting('quicklinks.source');
  const { links, allow } = useLinks();
  const layout = useSetting('quicklinks.layout');
  const columns = useSetting('quicklinks.gridColumns');
  const zoom = useSetting('quicklinks.zoom');
  const pinned = useSetting('quicklinks.keepOpen');
  const hidden = useSetting('quicklinks.hover');

  const fixedColumns = layout === 'grid' && columns !== 'auto';
  const name = nameOf(id);

  const pin = (next: boolean) => {
    postEvent('feature', 'Quicklinks pin');
    setSetting('quicklinks.keepOpen', next);
  };

  return (
    <ButtonPopup
      type="quicklinks"
      icon={LayoutGridIcon}
      zoom={zoom}
      hidden={hidden}
      pinned={pinned}
      onPin={pin}
      focusOn="a, [data-empty] button"
      onKeyDown={moveBetweenLinks}
    >
      <div
        className={cn(
          'glass box-border flex max-h-[min(65vh,calc(var(--radix-popover-content-available-height)-30px))] max-w-[calc(100vw-16px)] flex-col overflow-hidden text-[14px]',
          fixedColumns ? 'w-max min-w-[220px]' : 'w-[320px]',
        )}
      >
        <div className="flex shrink-0 items-center gap-2 py-2 ps-4 pe-2">
          <span className="me-auto min-w-0 truncate text-[15px] font-medium select-none">
            {name}
          </span>

          <PopupPin />
        </div>

        {links.length > 0 || allow ? (
          <div className="min-h-0 overflow-auto px-3 pt-4 pb-4">
            <LinkList popup />
          </div>
        ) : (
          <div data-empty className="flex flex-col items-center gap-4 px-4 pt-4 pb-6">
            <p className="m-0 text-center text-[14px] text-glass-muted select-none">
              {t('quicklinks.settings.empty')}
            </p>

            {source === 'links' && (
              <Button
                onClick={() => navigate(`/settings/widgets/${id}`)}
                icon={<PlusIcon />}
                label={t('quicklinks.settings.add_link')}
              />
            )}
          </div>
        )}
      </div>
    </ButtonPopup>
  );
}
