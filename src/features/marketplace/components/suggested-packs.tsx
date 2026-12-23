import { useState } from 'react';
import { MdExplore } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import { Items } from '@/features/marketplace/components/items';
import { useSuggestedPacks } from '@/features/marketplace/hooks/use-suggested-packs';

type Props = { category: 'quote_packs' | 'photo_packs'; limit?: number; minToShow?: number };

export function SuggestedPacks({ category, limit = 4, minToShow = 2 }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const suggestions = useSuggestedPacks(category, limit, minToShow);
  const { installItem } = useMarketplaceInstall();
  const [installing, setInstalling] = useState<Set<string>>(new Set());

  if (!suggestions?.length) return null;

  const quotes = category === 'quote_packs';

  const install = async (item: MarketplaceItem) => {
    const id = item.id || item.name;
    if (installing.has(id)) return;
    setInstalling((current) => new Set(current).add(id));
    try {
      const response = await fetch(`${API_URL}/marketplace/item/${id}`);
      const { data } = await response.json();
      installItem(data.type, data);
    } catch (error) {
      console.error('Failed to fetch full item details, installing with trending data:', error);
      installItem(item.type, item);
    } finally {
      setInstalling((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  return (
    <>
      <Row final={false}>
        <Content
          title={
            quotes
              ? t('quote.settings.suggested_packs.title')
              : t('background.settings.suggested_packs.title')
          }
          subtitle={
            quotes
              ? t('quote.settings.suggested_packs.description')
              : t('background.settings.suggested_packs.description')
          }
        />
        <Action>
          <Button
            type="settings"
            onClick={() => navigate(`/discover/${category}`)}
            icon={<MdExplore />}
            label={quotes ? t('quote.settings.explore_all') : t('background.settings.explore_all')}
          />
        </Action>
      </Row>
      <Items
        items={suggestions}
        toggleFunction={(item) => navigate(`/discover/item/${item.id || item.name}`)}
        onInstall={install}
        showChips={false}
        style={{ paddingBottom: '3rem' }}
      />
    </>
  );
}

export default SuggestedPacks;
