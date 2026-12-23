import { useRef, useState, type KeyboardEvent } from 'react';
import { MdCheck, MdClose, MdExpandMore, MdMyLocation } from 'react-icons/md';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { useDebouncedCallback } from 'use-debounce';
import { cn } from 'cn';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { fieldLabel } from '@/components/settings/controls/control';

type Place = {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  country?: string;
  state?: string;
};
type Props = {
  label?: string;
  name: string;
  category?: string;
  placeholder?: string;
  disabled?: boolean;
};

function storedName(raw: string | undefined) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.displayName
      ? (parsed.displayName as string)
      : null;
  } catch {
    return raw;
  }
}

const roundIcon =
  'shrink-0 cursor-pointer rounded-full p-1 text-glass-muted transition-all duration-200 hover:bg-modal-active hover:text-glass-foreground';

export function LocationSearch({ label, name, category, placeholder, disabled }: Props) {
  const t = useT();
  const current = storedName(useRawSetting(name));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController>(null);

  const save = (place: Place) => {
    const { name: placeName, displayName, lat, lon, country, state } = place;
    setRawSetting(name, JSON.stringify({ name: placeName, displayName, lat, lon, country, state }));
    localStorage.removeItem('currentWeather');
    setQuery('');
    setPlaces([]);
    setOpen(false);
    setFocused(-1);
    EventBus.emit('refresh', category);
  };

  const search = useDebouncedCallback(async (text: string) => {
    if (text.length < 2) {
      setPlaces([]);
      setLoading(false);
      return;
    }
    request.current?.abort();
    request.current = new AbortController();
    try {
      const response = await fetch(
        `${variables.constants.API_URL}/geocode?q=${encodeURIComponent(text)}`,
        {
          signal: request.current.signal,
        },
      );
      if (!response.ok) throw new Error('Search failed');
      setPlaces(await response.json());
      setFocused(-1);
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Location search error:', error);
        setPlaces([]);
      }
    } finally {
      setLoading(false);
    }
  }, 300);

  const locate = () => {
    setQuery(t('modals.main.loading'));
    setPlaces([]);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(
            `${variables.constants.API_URL}/gps?latitude=${coords.latitude}&longitude=${coords.longitude}`,
          );
          const [place] = await response.json();
          if (place) {
            save({
              name: place.name,
              displayName: [place.name, place.state, place.country].filter(Boolean).join(', '),
              lat: coords.latitude,
              lon: coords.longitude,
              country: place.country,
              state: place.state,
            });
          }
        } catch (error) {
          console.error('Auto location error:', error);
          setQuery('');
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        setQuery('');
      },
      { enableHighAccuracy: true },
    );
  };

  const keys = (event: KeyboardEvent) => {
    if (disabled) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      const place = places[focused >= 0 ? focused : 0];
      if (open && place) save(place);
    } else if (event.key === 'Escape') {
      if (query) {
        setQuery('');
        setPlaces([]);
      } else setOpen(false);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open && query.length >= 2) setOpen(true);
      else setFocused((index) => Math.min(index + 1, places.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setFocused((index) => Math.max(index - 1, 0));
    }
  };

  const message =
    places.length === 0 && query.length >= 2 && !loading
      ? t('widgets.weather.not_found')
      : query.length > 0 && query.length < 2
        ? `${t('modals.main.settings.sections.weather.location')}...`
        : null;
  const listbox = `location-search-${name}`;

  return (
    <div
      ref={container}
      className={cn(
        'relative flex w-[300px] flex-col gap-2',
        disabled && 'pointer-events-none cursor-not-allowed opacity-50',
      )}
      onClick={(event) => event.stopPropagation()}
    >
      {label && (
        <div className="mb-2 flex items-center justify-between">
          <label className={fieldLabel}>{label}</label>
          <span
            role="button"
            tabIndex={0}
            onClick={locate}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                locate();
              }
            }}
            className="flex cursor-pointer items-center gap-[5px] text-[0.75rem] font-medium tracking-[0.5px] text-brand uppercase outline-none hover:opacity-80 focus-visible:underline [&_svg]:text-[0.875rem]!"
          >
            <MdMyLocation />
            {t('modals.main.settings.sections.weather.auto')}
          </span>
        </div>
      )}
      <PopoverPrimitive.Root
        open={open && (places.length > 0 || message !== null)}
        onOpenChange={setOpen}
      >
        <PopoverPrimitive.Anchor asChild>
          <div
            onClick={() => {
              if (disabled) return;
              setOpen(true);
              input.current?.focus();
            }}
            className="flex h-14 cursor-text items-center justify-between gap-2 rounded-[12px] border border-modal-active bg-modal px-4 text-glass-foreground transition-all duration-200 outline-none focus-within:border-brand! focus-within:shadow-[0_0_0_3px_rgb(255_92_37/20%)] hover:border-glass-foreground"
          >
            <input
              ref={input}
              type="text"
              role="combobox"
              aria-label={label || name}
              aria-expanded={open}
              aria-controls={listbox}
              aria-activedescendant={focused >= 0 ? `${listbox}-${focused}` : undefined}
              disabled={disabled}
              placeholder={current || placeholder}
              value={query}
              onChange={(event) => {
                const text = event.target.value;
                setQuery(text);
                setLoading(text.length >= 2);
                search(text);
                if (text) setOpen(true);
              }}
              onKeyDown={keys}
              className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-[inherit] text-[0.875rem] text-glass-foreground outline-none placeholder:text-glass-foreground placeholder:opacity-100"
            />
            {query && (
              <MdClose
                className={cn(roundIcon, 'text-[1.25rem]!')}
                onClick={(event) => {
                  event.stopPropagation();
                  setQuery('');
                  setPlaces([]);
                  input.current?.focus();
                }}
              />
            )}
            {loading ? (
              <span className="box-border size-5 shrink-0 animate-[spin_0.8s_linear_infinite] rounded-full border-2 border-solid border-transparent border-t-brand border-r-brand" />
            ) : (
              <MdExpandMore
                className={cn(roundIcon, '-m-1 text-[1.5rem]!', open && 'rotate-180')}
              />
            )}
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            id={listbox}
            role="listbox"
            sideOffset={4}
            align="start"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (container.current?.contains(event.target as Node)) event.preventDefault();
            }}
            className="z-9999 box-border max-h-[min(250px,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) overflow-x-hidden overflow-y-auto rounded-[12px] border border-modal-active bg-background text-[1rem] shadow-[0_4px_12px_rgb(0_0_0/15%)] duration-200 ease-out data-[side=bottom]:slide-in-from-top-2.5 data-[side=top]:slide-in-from-bottom-2.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-[3px] [&::-webkit-scrollbar-thumb]:bg-modal-active [&::-webkit-scrollbar-thumb:hover]:bg-glass-foreground [&::-webkit-scrollbar-track]:bg-modal"
          >
            {places.length > 0
              ? places.map((place, index) => (
                  <div
                    key={`${place.lat}-${place.lon}`}
                    id={`${listbox}-${index}`}
                    role="option"
                    aria-selected={index === focused}
                    tabIndex={-1}
                    onClick={() => save(place)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') save(place);
                    }}
                    className={cn(
                      'group/option flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-glass-foreground transition-all duration-150 outline-none hover:bg-modal-active hover:pl-5',
                      index === focused &&
                        'border-0 border-l-2 border-solid border-brand bg-modal-active',
                    )}
                  >
                    <span className="flex flex-1 flex-col gap-0.5 overflow-hidden">
                      <span className="overflow-hidden font-medium text-ellipsis whitespace-nowrap">
                        {place.name}
                      </span>
                      {(place.state || place.country) && (
                        <span className="overflow-hidden text-[0.75rem] text-ellipsis whitespace-nowrap text-glass-muted">
                          {[place.state, place.country].filter(Boolean).join(', ')}
                        </span>
                      )}
                    </span>
                    <MdCheck className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-[0.875rem]! text-white opacity-0 group-hover/option:opacity-50" />
                  </div>
                ))
              : message && (
                  <div className="p-4 text-center text-[0.875rem] text-glass-muted">{message}</div>
                )}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

export default LocationSearch;
