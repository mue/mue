import { IconButton } from '@mue/ui/button';
import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { linkStyle } from '@/components/classes';
import { useT } from '@/lib/i18n';

import { useShownWidgets } from '@/features/widgets/api/items';
import { editorPath } from '@/features/widgets/editor/route';
import type { GalleryEntry } from '@/features/widgets/gallery/entries';

const wholeCard =
  'scale-none! after:absolute after:inset-0 after:rounded-[12px] after:content-[""] focus-visible:ring-1 focus-visible:ring-border focus-visible:after:ring-2 focus-visible:after:ring-ring group-hover/card:bg-primary! group-hover/card:text-primary-foreground group-hover/card:ring-primary';

export function GalleryCard({ name, about, author, picture, add }: GalleryEntry) {
  const t = useT();
  const shown = useShownWidgets();

  const [added, setAdded] = useState<string | null>(null);

  const present = shown.some(({ id }) => id === added);

  return (
    <li
      data-glide
      className={cn(
        'group/card relative flex min-w-0 flex-col gap-2 rounded-[12px] bg-card p-2 ring-1 ring-border transition-[background-color,box-shadow,scale] duration-200 ease-out-expo [content-visibility:auto] [contain-intrinsic-size:auto_156px] motion-reduce:transition-none',
        !present && 'hover:ring-2 hover:ring-brand has-[button:active]:scale-98',
      )}
    >
      {picture}

      <div className="flex min-h-11 items-center gap-2 ps-1.5">
        <div className="min-w-0 flex-1">
          <h3 className="m-0! line-clamp-2 text-[14px]! leading-snug font-medium text-foreground">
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
                  className={`${linkStyle} relative before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] rounded-[4px] border-0 bg-transparent p-0 text-[12px]! font-medium [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring`}
                >
                  {t('widgets.settings.show')}
                </button>
              </span>
            ) : (
              <>
                {about && <span className="line-clamp-2">{about}</span>}

                {author && (
                  <span className="block truncate">{t('marketplace.by', { author })}</span>
                )}
              </>
            )}
          </div>
        </div>

        <IconButton
          label={t('widgets.settings.add_name', { name })}
          tooltip={present}
          onClick={() => add(setAdded)}
          className={cn(!present && wholeCard)}
        >
          <PlusIcon className="transition-[rotate] duration-300 ease-out-expo [button:hover>&]:rotate-90 motion-reduce:transition-none" />
        </IconButton>
      </div>
    </li>
  );
}
