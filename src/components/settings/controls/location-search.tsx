import { useQuery } from '@tanstack/react-query';
import { LocateFixedIcon } from 'lucide-react';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';

import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import { fieldLabel } from '@/components/settings/controls/control';
import { ActionLink } from '@/components/settings/controls/reset-link';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { useSetting, useSettingActions } from '@/lib/settings';

type Place = {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  country?: string;
  state?: string;
};

export function LocationSearch({ label, placeholder }: { label: string; placeholder: string }) {
  const t = useT();
  const location = useSetting('weather.location');
  const { setSetting } = useSettingActions();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const [debounced] = useDebounce(query, 300);

  const searching = query.length >= 2;

  const { data = [], isFetching } = useQuery({
    queryKey: ['geocode', debounced],
    queryFn: ({ signal }) =>
      fetchJSON<Place[]>(`${API_URL}/geocode?q=${encodeURIComponent(debounced)}`, { signal }),
    enabled: debounced.length >= 2,
    staleTime: Infinity,
  });

  const places = searching ? data : [];
  const loading = isFetching || query !== debounced;

  const save = ({ name, displayName, lat, lon }: Place) => {
    setSetting('weather.location', { name, displayName, lat, lon });
    setOpen(false);
  };

  const locate = () => {
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lon } }) => {
        try {
          const [place] = await fetchJSON<Place[]>(
            `${API_URL}/gps?latitude=${lat}&longitude=${lon}`,
          );

          if (place) {
            const displayName = [place.name, place.state, place.country].filter(Boolean).join(', ');

            save({ name: place.name, displayName, lat, lon });
          }
        } catch (error) {
          console.error('Auto location error:', error);
        }

        setLocating(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        setLocating(false);
      },
      { enableHighAccuracy: true },
    );
  };

  return (
    <div className="relative flex w-[300px] flex-col gap-2">
      <div className="mb-2 flex items-center justify-between">
        <label className={fieldLabel}>{label}</label>

        <ActionLink
          icon={<LocateFixedIcon />}
          label={t('weather.settings.auto')}
          onClick={locate}
        />
      </div>

      <Combobox
        label={label}
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        text={locating ? t('app.loading') : location?.displayName || location?.name || placeholder}
      >
        {places.map((place) => {
          const id = `${place.lat},${place.lon}`;

          return (
            <ComboboxOption key={id} value={id} onSelect={() => save(place)}>
              <span className="flex flex-1 flex-col gap-0.5 overflow-hidden">
                <span className="truncate font-medium">{place.name}</span>

                <span className="truncate text-[0.75rem] text-glass-muted">
                  {[place.state, place.country].filter(Boolean).join(', ')}
                </span>
              </span>
            </ComboboxOption>
          );
        })}

        {searching && places.length === 0 && (
          <div className="p-4 text-center text-[0.875rem] text-glass-muted">
            {loading ? t('app.loading') : t('weather.widget.not_found')}
          </div>
        )}
      </Combobox>
    </div>
  );
}
