import { cn } from 'cn';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleXIcon,
  FilmIcon,
  ImageIcon,
  TvIcon,
} from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import type { CustomBackground as Background } from '@/features/background/api/custom-background-db';
import { generateBlurHashDataUrl } from '@/features/background/media/blur-hash';
import { formatBytes } from '@/features/background/media/image-metadata';
import videoCheck from '@/features/background/media/video-check';

const corner =
  'absolute top-2 right-2 z-2 flex items-center justify-center rounded-[4px] bg-black/60 p-1 [&_svg]:text-[20px] [&_svg]:text-white transition-opacity duration-200 group-hover:opacity-0 group-has-checked:opacity-0';

type Props = {
  bg: Background;
  selected: boolean;
  selecting: boolean;
  first: boolean;
  last: boolean;
  onToggle: () => void;
  onNeighbour: (offset: number) => void;
  onRemove: () => void;
};

export function CustomBackgroundCard({
  bg,
  selected,
  selecting,
  first,
  last,
  onToggle,
  onNeighbour,
  onRemove,
}: Props) {
  const t = useT();

  const video = videoCheck(bg.url);
  const blur = bg.blurHash && !video ? generateBlurHashDataUrl(bg.blurHash, 32, 32) : null;

  return (
    <div
      role="presentation"
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest('[data-nav]')) {
          onToggle();
        }
      }}
      className="group relative cursor-pointer overflow-hidden rounded-[12px] bg-card ring-1 ring-border transition-shadow duration-200 has-checked:ring-2 has-checked:ring-brand"
    >
      <div
        className={cn(
          'absolute top-2 left-2 z-12 opacity-0 transition-opacity duration-200 group-hover:opacity-100 has-checked:opacity-100',
          selecting && 'opacity-100',
        )}
      >
        <input
          type="checkbox"
          aria-label={bg.name || t('background.settings.source.unnamed')}
          checked={selected}
          onChange={onToggle}
          className="relative size-5 cursor-pointer appearance-none rounded-[4px] border-2 border-solid border-white bg-black/60 shadow-[0_2px_8px_rgb(0_0_0/30%)] backdrop-blur-[4px] transition-all duration-200 checked:border-[var(--brand)] checked:bg-[var(--brand)] checked:after:absolute checked:after:top-0.5 checked:after:left-[5px] checked:after:h-2.5 checked:after:w-[5px] checked:after:rotate-45 checked:after:border-0 checked:after:border-r-2 checked:after:border-b-2 checked:after:border-solid checked:after:border-white checked:after:content-[''] hover:scale-110 hover:border-[var(--brand)]"
        />
      </div>

      <div className="relative aspect-[4/3] w-full overflow-hidden bg-modal">
        {blur && (
          <div
            className="absolute inset-0 z-0 bg-cover bg-center blur-[20px]"
            style={{ backgroundImage: `url(${blur})` }}
          />
        )}

        {video && !bg.thumbnail ? (
          <div className="flex size-full items-center justify-center bg-modal">
            <TvIcon className="text-[60px] text-muted-foreground" />
          </div>
        ) : (
          <>
            <img
              alt={bg.name || t('background.settings.source.unnamed')}
              src={video ? (bg.thumbnail as string) : bg.url}
              loading="lazy"
              className="relative z-1 size-full object-cover"
            />

            <div className={corner}>{video ? <FilmIcon /> : <ImageIcon />}</div>
          </>
        )}

        <div
          data-nav
          className="pointer-events-none absolute top-1/2 right-0 left-0 z-2 flex -translate-y-1/2 justify-between px-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        >
          {(
            [
              [-1, <ChevronLeftIcon key="icon" />, first, 'show_previous'],
              [1, <ChevronRightIcon key="icon" />, last, 'show_next'],
            ] as const
          ).map(([offset, icon, disabled, label]) => (
            <button
              key={offset}
              type="button"
              aria-label={t(`background.settings.source.${label}`)}
              onClick={() => onNeighbour(offset)}
              disabled={disabled}
              className="pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 text-white backdrop-blur-[8px] transition-all duration-200 enabled:hover:scale-110 enabled:hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-30 [&_svg]:text-[24px]"
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1 px-3 py-2.5">
        <span className="truncate text-[14px] font-medium text-foreground" title={bg.name}>
          {bg.name || t('background.settings.source.unnamed')}
        </span>

        <div className="flex flex-wrap gap-2 text-[12px] text-muted-foreground">
          {bg.dimensions && (
            <span className="inline-block">
              {bg.dimensions.width} × {bg.dimensions.height}
            </span>
          )}

          {bg.fileSize ? <span className="inline-block">{formatBytes(bg.fileSize)}</span> : null}

          {bg.folder && (
            <span className="inline-block rounded-[4px] bg-modal-active px-2 py-0.5 text-[11px]">
              {bg.folder}
            </span>
          )}
        </div>
      </div>

      <Hint label={t('background.settings.source.remove')}>
        <button
          type="button"
          aria-label={t('background.settings.source.remove')}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className="absolute top-2 right-2 z-11 flex size-8 cursor-pointer items-center justify-center rounded-full border-0 bg-[rgb(255_71_87/90%)] text-white opacity-0 shadow-[0_2px_8px_rgb(0_0_0/30%)] transition-all duration-200 group-hover:opacity-100 group-has-checked:opacity-100 hover:scale-110 hover:bg-[rgb(255_71_87)] [&_svg]:text-[20px]"
        >
          <CircleXIcon />
        </button>
      </Hint>
    </div>
  );
}
