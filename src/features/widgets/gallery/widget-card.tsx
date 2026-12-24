import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { linkStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import { useShownWidgets } from '@/features/widgets/api/items';
import { editorPath } from '@/features/widgets/editor/route';
import type { GalleryEntry } from '@/features/widgets/gallery/entries';

export function GalleryCard({ name, about, author, picture, add }: GalleryEntry) {
  const t = useT();
  const shown = useShownWidgets();

  const [added, setAdded] = useState<string | null>(null);

  const present = shown.some(({ id }) => id === added);

  return (
    <li className="group/card flex min-w-0 flex-col gap-2 rounded-[12px] bg-card p-2 ring-1 ring-border [content-visibility:auto] [contain-intrinsic-size:auto_156px]">
      {picture}

      <div className="flex min-h-11 items-center gap-2 ps-1.5">
        <div className="min-w-0 flex-1">
          <h3 className="m-0! truncate text-[14px]! leading-snug font-medium text-foreground">
            {name}
          </h3>

          <div role="status" className="text-[12px] leading-snug text-muted-foreground">
            {present ? (
              <span className="flex flex-wrap items-center gap-x-2">
                <span className="flex items-center gap-1 text-foreground">
                  <CheckIcon aria-hidden className={cn(popStyles, 'text-brand-ink')} />
                  {t('widgets.settings.added')}
                </span>

                <button
                  type="button"
                  onClick={() => navigate(editorPath(added))}
                  className={`${linkStyle} rounded-[4px] border-0 bg-transparent p-0 text-[12px]! font-medium [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring`}
                >
                  {t('widgets.settings.show')}
                </button>
              </span>
            ) : (
              <>
                {about && <span className="block truncate">{about}</span>}

                {author && (
                  <span className="block truncate">{t('marketplace.by', { author })}</span>
                )}
              </>
            )}
          </div>
        </div>

        <Button
          type="icon"
          icon={
            <PlusIcon className="transition-[rotate] duration-300 ease-out-expo [button:hover>&]:rotate-90 motion-reduce:transition-none" />
          }
          tooltipTitle={t('widgets.settings.add_name', { name })}
          onClick={() => add(setAdded)}
        />
      </div>
    </li>
  );
}
