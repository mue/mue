import { useEffect, useState, type CSSProperties } from 'react';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { cn } from 'cn';
import { useT } from '@/lib/i18n';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { ItemCard, type CardProps } from '@/features/marketplace/components/item-card';
import { getRawSetting } from '@/lib/settings';

const categories = {
  quotes: 'quote_packs',
  photos: 'photo_packs',
  presets: 'preset_settings',
} as const;
type Category = 'all' | keyof typeof categories;

const matches = (item: MarketplaceItem, filter: string, category: Category) => {
  const needle = filter.toLowerCase();
  const text =
    filter === '' ||
    item.name?.toLowerCase().includes(needle) ||
    item.author?.toLowerCase().includes(needle) ||
    item.type?.toLowerCase().includes(needle);
  return category === 'all' ? text : text && item.type === categories[category];
};

const installedNames = () =>
  new Set(
    (JSON.parse(getRawSetting('installed') || '[]') as MarketplaceItem[]).map((item) => item.name),
  );

type Props = Pick<
  CardProps,
  'toggleFunction' | 'onCollection' | 'isCurator' | 'onUninstall' | 'onTogglePack' | 'onInstall'
> & {
  items?: MarketplaceItem[];
  filter?: string;
  filterOptions?: boolean;
  onSortChange?: (value: string) => void;
  isAdded?: boolean;
  viewType?: 'grid' | 'list';
  showChips?: boolean;
  style?: CSSProperties;
};

const filterLabels: Record<Category, string> = {
  all: 'All',
  quotes: 'Quotes',
  photos: 'Photos',
  presets: 'Presets',
};

export function Items({
  items,
  filter = '',
  filterOptions = false,
  onSortChange,
  isAdded = false,
  viewType = 'grid',
  showChips = true,
  style,
  ...card
}: Props) {
  const t = useT();
  const [category, setCategory] = useState<Category>('all');
  const [installed, setInstalled] = useState(installedNames);

  useEffect(() => {
    const refresh = () => setInstalled(installedNames());
    window.addEventListener('installedAddonsChanged', refresh);
    return () => window.removeEventListener('installedAddonsChanged', refresh);
  }, []);

  return (
    <>
      {filterOptions && (
        <div className="my-5 flex flex-row items-center justify-between gap-5">
          <div className="flex flex-row items-center gap-3">
            {(Object.keys(filterLabels) as Category[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={cn(
                  'cursor-pointer rounded-3xl border-0 px-5 py-2 text-[14px] font-medium whitespace-nowrap select-none transition-all duration-200 [font-family:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/50',
                  category === id
                    ? 'bg-white text-black hover:bg-[#f0f0f0]'
                    : 'bg-modal-active text-glass-foreground hover:bg-white/15',
                )}
              >
                {filterLabels[id]}
              </button>
            ))}
          </div>
          <Dropdown
            label={t('marketplace.library.sort.title')}
            name="sortMarketplace"
            onChange={(value) => onSortChange?.(value)}
            items={[
              { value: 'a-z', text: t('marketplace.library.sort.options.name_asc') },
              { value: 'z-a', text: t('marketplace.library.sort.options.name_desc') },
            ]}
          />
        </div>
      )}
      <div
        data-view={viewType}
        style={style}
        className={cn(
          'group/items mt-[15px] mb-[30px]',
          viewType === 'list'
            ? 'flex flex-col gap-3'
            : 'grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6',
        )}
      >
        {items
          ?.filter((item) => matches(item, filter, filterOptions ? category : 'all'))
          .map((item, index) => (
            <ItemCard
              key={index}
              item={item}
              isInstalled={installed.has(item.name)}
              isAdded={isAdded}
              showChips={showChips}
              {...card}
            />
          ))}
      </div>
    </>
  );
}

export default Items;
