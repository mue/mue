import { Skeleton } from '@mue/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { WifiOffIcon } from 'lucide-react';

import { emptyItems } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { EmptyState } from '@/components/ui/empty-state';
import { THEMES_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { updateSetting, useSetting } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';
import { crossFade } from '@/utils/cross-fade';
import { times } from '@/utils/times';

import { LoadFailed } from '@/features/marketplace/components/load-failed';
import { isHex } from '@/features/settings/api/contrast';
import { shadeOf, type Palette, type Theme } from '@/features/settings/api/theme';
import { MiniWindow } from '@/features/settings/sections/appearance-previews';

type MarketplaceTheme = { name: string; author?: string } & Omit<Palette, 'text'> & {
    text?: string;
  };

const HOUR = 60 * 60 * 1000;

async function fetchThemes(signal: AbortSignal) {
  const themes = await fetchJSON<MarketplaceTheme[]>(THEMES_URL, { signal });

  return themes.filter(({ background, text, accent }) => {
    return isHex(background) && isHex(accent) && (!text || isHex(text));
  });
}

const paletteOf = ({ background, text = '', accent }: MarketplaceTheme): Palette => {
  return { background, text, accent };
};

const idOf = ({ background, text, accent }: Palette) => {
  return [background, text, accent].join().toLowerCase();
};

const grid = 'grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-x-3 gap-y-4 p-4';

function TileSkeletons() {
  return times(10).map((index) => (
    <div key={index} className="flex flex-col gap-2">
      <Skeleton className="h-22 rounded-[10px]" />
      <Skeleton className="h-3.5 w-2/3" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  ));
}

export function ThemeList() {
  const t = useT();
  const offline = useOffline();
  const theme = useSetting('app.theme');
  const palette = useSetting('app.palette');

  const {
    data: themes = [],
    isError,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ['themes'],
    queryFn: ({ signal }) => fetchThemes(signal),
    enabled: !offline,
    staleTime: HOUR,
  });

  const selected = theme === 'custom' ? idOf(palette) : '';

  const isOwn = theme === 'custom' && !themes.some((item) => idOf(paletteOf(item)) === selected);

  const wear = (changes: { theme: Theme; palette: Palette }) => {
    crossFade(() => updateSetting('app', (app) => ({ ...app, ...changes })));
  };

  const use = (name: string, next: Palette) => {
    wear({ theme: 'custom', palette: next });

    if (isOwn) {
      undoToast(t('settings.appearance.theme.gallery.applied', { name }), () => {
        wear({ theme, palette });
      });
    }
  };

  if (isError && !offline) {
    return (
      <LoadFailed
        className={emptyItems}
        title={t('marketplace.shelf.themes_failed')}
        onRetry={() => void refetch()}
      />
    );
  }

  if (offline) {
    return (
      <EmptyState
        className={emptyItems}
        icon={<WifiOffIcon />}
        title={t('marketplace.offline.title')}
        description={t('marketplace.offline.description')}
      />
    );
  }

  return (
    <>
      {(['dark', 'light'] as const).map((shade) => (
        <Group key={shade} title={t(`settings.appearance.theme.options.${shade}`)}>
          <div className={grid} aria-busy={isPending}>
            {isPending && <TileSkeletons />}

            {themes
              .map((item) => ({ ...item, colours: paletteOf(item) }))
              .filter(({ colours }) => shadeOf({ theme: 'custom', palette: colours }) === shade)
              .map(({ name, author, colours }) => {
                const isSelected = idOf(colours) === selected;

                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => use(name, colours)}
                    className="group flex min-w-0 cursor-pointer flex-col gap-2 rounded-[10px] border-0 bg-transparent p-0 text-start text-inherit focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'relative isolate block h-22 w-full overflow-hidden rounded-[10px] bg-muted transition-shadow duration-150',
                        isSelected
                          ? 'ring-2 ring-brand'
                          : 'ring-1 ring-border group-hover:ring-2 group-hover:ring-input',
                      )}
                    >
                      <MiniWindow
                        colours={colours}
                        className="transition-transform duration-300 ease-out-expo group-hover:-translate-y-1 motion-reduce:transition-none"
                      />
                    </span>

                    <span className="w-full min-w-0 px-0.5">
                      <span className="block truncate text-[13px] font-medium text-foreground">
                        {name}
                      </span>

                      {author && (
                        <span className="block truncate text-[12px] text-muted-foreground">
                          {t('marketplace.by', { author })}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
          </div>
        </Group>
      ))}
    </>
  );
}

export function Themes() {
  const t = useT();

  return (
    <>
      <Header title={t('settings.appearance.theme.gallery.title')} />
      <ThemeList />
    </>
  );
}
