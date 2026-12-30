import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CheckIcon, LocateFixedIcon, MapPinIcon } from 'lucide-react';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';

import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import { menuCheck } from '@/components/settings/controls/menu-classes';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { useSetting, useSettingActions } from '@/lib/settings';
import { toast } from '@/lib/toast';

type Place = {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  country?: string;
  state?: string;
};

const icon = 'shrink-0 text-[16px] text-muted-foreground';

type Props = {
  label: string;
  placeholder: string;
  value?: { name: string; displayName?: string } | null;
  onChange?: (place: Pick<Place, 'name' | 'displayName' | 'lat' | 'lon'>) => void;
};

export function LocationSearch({ label, placeholder, value, onChange }: Props) {
  const t = useT();
  const saved = useSetting('weather.location');
  const location = onChange ? value : saved;
  const { setSetting } = useSettingActions();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const [debounced] = useDebounce(query, 300);

  const searching = query.trim().length >= 2;
  const current = location?.displayName || location?.name || placeholder;

  const { data = [], isFetching } = useQuery({
    queryKey: ['geocode', debounced],
    queryFn: ({ signal }) =>
      fetchJSON<Place[]>(`${API_URL}/geocode?q=${encodeURIComponent(debounced)}`, { signal }),
    enabled: debounced.length >= 2,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });

  const places = searching ? data : [];
  const loading = isFetching || query !== debounced;

  const save = ({ name, displayName, lat, lon }: Place) => {
    const chosen = { name, displayName, lat, lon };

    if (onChange) {
      onChange(chosen);
    } else {
      setSetting('weather.location', chosen);
    }

    setOpen(false);
  };

  const failed = (error: unknown) => {
    console.error('Could not find the location:', error);
    toast(t('weather.settings.location.failed'));
    setLocating(false);
  };

  const locate = () => {
    setOpen(false);
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lon } }) => {
        try {
          const [place] = await fetchJSON<Place[]>(
            `${API_URL}/gps?latitude=${lat}&longitude=${lon}`,
          );

          if (!place) {
            throw new Error('No place was found there');
          }

          const displayName = [place.name, place.state, place.country].filter(Boolean).join(', ');

          save({ name: place.name, displayName, lat, lon });
          setLocating(false);
        } catch (error) {
          failed(error);
        }
      },
      failed,
      { enableHighAccuracy: true },
    );
  };

  return (
    <Combobox
      label={label}
      searchLabel={t('weather.settings.location.search')}
      align="start"
      className="w-[240px] max-w-full"
      open={open}
      onOpenChange={setOpen}
      query={query}
      onQueryChange={setQuery}
      text={locating ? t('app.loading') : current}
    >
      {!searching && (
        <>
          <ComboboxOption value="locate" onSelect={locate}>
            <LocateFixedIcon className={icon} />
            <span className="flex-1 truncate">{t('weather.settings.location.use_mine')}</span>
          </ComboboxOption>

          <ComboboxOption value="current" onSelect={() => setOpen(false)}>
            <MapPinIcon className={icon} />
            <span className="flex-1 truncate">{current}</span>
            <CheckIcon className={menuCheck} />
          </ComboboxOption>
        </>
      )}

      {places.map((place) => {
        const id = `${place.lat},${place.lon}`;

        return (
          <ComboboxOption key={id} value={id} onSelect={() => save(place)}>
            <MapPinIcon className={icon} />

            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{place.name}</span>

              <span className="truncate text-[12px] text-muted-foreground">
                {[place.state, place.country].filter(Boolean).join(', ')}
              </span>
            </span>
          </ComboboxOption>
        );
      })}

      {searching && places.length === 0 && (
        <div className="px-3 py-4 text-center text-[13px] text-muted-foreground">
          {loading ? t('app.loading') : t('weather.settings.location.none', { query })}
        </div>
      )}
    </Combobox>
  );
}
