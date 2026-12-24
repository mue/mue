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

import { isHex, type Palette } from '@/features/settings/api/contrast';
import { shadeOf } from '@/features/settings/api/theme';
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

export function Themes() {
  const t = useT();
  const offline = useOffline();
  const theme = useSetting('app.theme');
  const palette = useSetting('app.palette');

  const { data: themes = [], isError } = useQuery({
    queryKey: ['themes'],
    queryFn: ({ signal }) => fetchThemes(signal),
    enabled: !offline,
    staleTime: HOUR,
  });

  const selected = theme === 'custom' ? idOf(palette) : '';

  const use = (next: Palette) => {
    updateSetting('app', (app) => ({ ...app, theme: 'custom' as const, palette: next }));
  };

  const header = <Header title={t('settings.appearance.theme.gallery.title')} />;

  if (offline || isError) {
    return (
      <>
        {header}

        <EmptyState
          className={emptyItems}
          icon={<WifiOffIcon />}
          title={t('marketplace.offline.title')}
          description={t('marketplace.offline.description')}
        />
      </>
    );
  }

  return (
    <>
      {header}

      {(['dark', 'light'] as const).map((shade) => (
        <Group key={shade} title={t(`settings.appearance.theme.options.${shade}`)}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-x-3 gap-y-4 p-4">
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
                    onClick={() => use(colours)}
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
                      <MiniWindow colours={colours} />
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
