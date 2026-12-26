import { Segmented } from '@mue/ui/segmented';
import { Grid3x3Icon, ListIcon } from 'lucide-react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { SearchInput } from '@/components/settings/controls/search-input';
import { setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';

import { postEvent } from '@/features/stats/api/stats';

const VIEWS = [
  ['grid', Grid3x3Icon],
  ['list', ListIcon],
] as const;

type Props = {
  query: string;
  sort: string;
  view: 'grid' | 'list';
  onQueryChange: (query: string) => void;
};

export function LibraryControls({ query, sort, view, onQueryChange }: Props) {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex min-w-0 flex-1 basis-60">
        <SearchInput
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t('marketplace.library.search')}
        />
      </div>

      <Dropdown
        label={t('marketplace.library.sort.title')}
        value={sort}
        onChange={(value) => {
          setAppState({ librarySort: value });
          postEvent('marketplace', 'Sort');
        }}
        items={[
          { value: 'newest', text: t('marketplace.library.sort.options.newest') },
          { value: 'a-z', text: t('marketplace.library.sort.options.name_asc') },
          { value: 'recently-updated', text: t('marketplace.library.recently_updated') },
        ]}
      />

      <Segmented
        label={t('common.view_mode.title')}
        value={view}
        onChange={(libraryView) => setAppState({ libraryView })}
        options={VIEWS.map(([type, Icon]) => ({
          value: type,
          icon: <Icon aria-hidden />,
          label: <span className="sr-only">{t(`common.view_mode.options.${type}`)}</span>,
          tooltip: t(`common.view_mode.options.${type}`),
        }))}
      />
    </div>
  );
}
