import { buttonStyles } from '@mue/ui/button';
import { cn } from 'cn';
import { GlobeIcon, GripVerticalIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { field, panelRows } from '@/components/classes';
import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import { Group } from '@/components/settings/group';
import { Header, useInEditorPanel } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Hint } from '@/components/ui/hint';
import { Sortable, useSortableItem } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { type City, cityName } from '@/features/time/cities';
import timezones from '@/features/time/timezones.json';

type RowProps = { city: City; onRename: (name: string) => void; onRemove: () => void };

const searchable = (zone: string) => zone.replaceAll('_', ' ').toLowerCase();

function CityRow({ city, onRename, onRemove }: RowProps) {
  const t = useT();
  const { item, handle } = useSortableItem(city.id);

  return (
    <li
      {...item}
      className="flex min-h-13 items-center gap-2 bg-card px-3 py-2 first:rounded-t-[12px] last:rounded-b-[12px]"
    >
      <Hint label={t('todo.widget.reorder')}>
        <button
          type="button"
          {...handle}
          aria-label={t('todo.widget.reorder')}
          className="grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-[6px] border-0 bg-transparent p-0 text-[16px] text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        >
          <GripVerticalIcon />
        </button>
      </Hint>

      <input
        type="text"
        value={city.name}
        placeholder={cityName({ ...city, name: '' })}
        aria-label={t('time.settings.world.city_name', { city: cityName({ ...city, name: '' }) })}
        onChange={(event) => onRename(event.target.value)}
        className={cn(field, 'min-w-0 flex-1')}
      />

      <span className="w-40 shrink-0 truncate text-[13px] text-muted-foreground in-data-compact:hidden max-md:hidden">
        {city.zone.replaceAll('_', ' ')}
      </span>

      <Button
        type="icon"
        onClick={onRemove}
        icon={<Trash2Icon />}
        tooltipTitle={t('common.actions.remove')}
      />
    </li>
  );
}

const newCity = (zone: string): City => {
  return { id: Math.random().toString(36).slice(2, 10), zone, name: '' };
};

export function CityOptions({ page = false }: { page?: boolean }) {
  const t = useT();
  const inHeader = !useInEditorPanel() && page;
  const cities = useSetting('time.cities');
  const { setSetting } = useSettingActions();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const title = t('time.settings.world.cities');
  const addLabel = t('time.settings.world.add');
  const save = (next: City[]) => setSetting('time.cities', next);

  const add = (zone: string) => {
    save([...cities, newCity(zone)]);
    setOpen(false);
  };

  const addCity = (
    <Combobox
      label={addLabel}
      className={cn(inHeader && buttonStyles())}
      open={open}
      onOpenChange={setOpen}
      query={query}
      onQueryChange={setQuery}
      text={
        <span className="flex items-center gap-2">
          <PlusIcon className="text-[16px]" />
          {addLabel}
        </span>
      }
    >
      {timezones
        .filter((zone) => searchable(zone).includes(query.trim().toLowerCase()))
        .map((zone) => (
          <ComboboxOption key={zone} value={zone} onSelect={() => add(zone)}>
            <span className="flex-1 truncate">{cityName({ zone, name: '' })}</span>

            <span className="truncate text-[12px] text-muted-foreground">
              {zone.split('/').slice(0, -1).join(', ').replaceAll('_', ' ')}
            </span>
          </ComboboxOption>
        ))}
    </Combobox>
  );

  return (
    <>
      {page && <Header title={title}>{inHeader && addCity}</Header>}

      <Group title={!page && title} action={!inHeader && addCity}>
        {cities.length > 0 ? (
          <Sortable items={cities} getId={({ id }) => id} onChange={save}>
            <ul className={cn(panelRows, 'ring-0')}>
              {cities.map((city) => (
                <CityRow
                  key={city.id}
                  city={city}
                  onRename={(name) =>
                    save(cities.map((other) => (other.id === city.id ? { ...other, name } : other)))
                  }
                  onRemove={() => save(cities.filter(({ id }) => id !== city.id))}
                />
              ))}
            </ul>
          </Sortable>
        ) : (
          <EmptyState icon={<GlobeIcon />} title={t('time.settings.world.empty')} />
        )}
      </Group>
    </>
  );
}
