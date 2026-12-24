import { IconButton } from '@mue/ui/button';
import { Menu } from '@mue/ui/menu';
import { packActionStyles, packTitleStyles } from '@mue/ui/pack-card';
import { cn } from 'cn';
import { EllipsisIcon, FilmIcon, ImageIcon, ImageOffIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { card } from '@/components/classes';
import { useT } from '@/lib/i18n';

import type { CustomBackground as Background } from '@/features/background/api/custom-background-db';
import { generateBlurHashDataUrl } from '@/features/background/media/blur-hash';
import { formatBytes } from '@/features/background/media/image-metadata';
import videoCheck from '@/features/background/media/video-check';

type Props = {
  bg: Background;
  shown: boolean;
  selected: boolean;
  selecting: boolean;
  onShow: () => void;
  onToggle: () => void;
  onRemove: () => void;
};

export function CustomBackgroundCard({
  bg,
  shown,
  selected,
  selecting,
  onShow,
  onToggle,
  onRemove,
}: Props) {
  const t = useT();

  const [failed, setFailed] = useState(false);

  const name = bg.name || t('background.settings.source.unnamed');
  const video = videoCheck(bg.url);
  const picture = video ? bg.thumbnail : bg.url;
  const blur = bg.blurHash && !video ? generateBlurHashDataUrl(bg.blurHash) : null;

  const caption = [
    bg.folder,
    bg.dimensions && `${bg.dimensions.width} × ${bg.dimensions.height}`,
    bg.fileSize && formatBytes(bg.fileSize),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <li>
      <article
        className={cn(
          card,
          'flex h-full flex-col',
          (selecting ? selected : shown) && 'ring-2 ring-brand!',
        )}
      >
        <div
          className="relative grid aspect-[4/3] shrink-0 place-items-center overflow-hidden bg-muted bg-cover bg-center text-[32px] text-muted-foreground"
          style={blur && !failed ? { backgroundImage: `url(${blur})` } : undefined}
        >
          {picture && !failed ? (
            <img
              src={picture}
              alt=""
              loading="lazy"
              draggable={false}
              onError={() => setFailed(true)}
              className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out-expo group-hover/card:scale-105 motion-reduce:transition-none"
            />
          ) : video ? (
            <FilmIcon aria-hidden />
          ) : (
            <ImageOffIcon aria-hidden />
          )}

          {video && picture && (
            <span className="absolute end-2.5 bottom-2.5 grid size-7 place-items-center rounded-full bg-background/90 text-[14px] text-foreground">
              <FilmIcon aria-hidden />
            </span>
          )}
        </div>

        <label
          className={cn(
            packActionStyles,
            'absolute start-2.5 top-2.5 z-1 has-focus-visible:ring-2 has-focus-visible:ring-ring',
            !selecting &&
              'opacity-0 group-focus-within/card:opacity-100 group-hover/card:opacity-100 pointer-coarse:opacity-100',
          )}
        >
          <input
            type="checkbox"
            aria-label={t('background.settings.source.select_image', { name })}
            checked={selected}
            onChange={onToggle}
            className="m-0 size-4 cursor-pointer accent-brand outline-hidden"
          />
        </label>

        {!selecting && (
          <div className="absolute end-2.5 top-2.5 z-1">
            <Menu
              trigger={
                <IconButton
                  variant="ghost"
                  label={`${t('marketplace.library.more')}: ${name}`}
                  className={packActionStyles}
                >
                  <EllipsisIcon />
                </IconButton>
              }
              items={[
                {
                  label: t('toasts.show_now'),
                  icon: <ImageIcon />,
                  disabled: shown,
                  onSelect: onShow,
                },
                {
                  label: t('common.actions.remove'),
                  icon: <Trash2Icon />,
                  destructive: true,
                  onSelect: onRemove,
                },
              ]}
            />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col p-4">
          <button
            type="button"
            title={name}
            aria-current={shown || undefined}
            onClick={selecting ? onToggle : onShow}
            className={cn(packTitleStyles, 'block max-w-full truncate')}
          >
            {name}
          </button>

          {caption && (
            <p className="m-0 mt-1 truncate text-(length:--text-caption) text-muted-foreground tabular-nums">
              {caption}
            </p>
          )}
        </div>
      </article>
    </li>
  );
}
