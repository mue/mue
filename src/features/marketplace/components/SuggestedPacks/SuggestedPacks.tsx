import { useState, type ComponentType, type ReactNode } from 'react';
import { MdExplore } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { Button as LegacyButton } from 'components/Elements';
import { Action, Content, Row } from 'components/Layout/Settings/Item';
import { API_URL } from 'config/constants';
import { useT } from 'contexts';
import type { MarketplaceItem } from '../../types';
import { useMarketplaceInstall } from '../hooks/useMarketplaceInstall';
import { Items } from '../Items/Items';
import { useSuggestedPacks } from './useSuggestedPacks';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}>;

type Props = { category: 'quote_packs' | 'photo_packs'; limit?: number; minToShow?: number };

export function SuggestedPacks({ category, limit = 4, minToShow = 2 }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const suggestions = useSuggestedPacks(category, limit, minToShow);
  const { installItem } = useMarketplaceInstall();
  const [installing, setInstalling] = useState<Set<string>>(new Set());

  if (!suggestions?.length) return null;

  const section = `modals.main.settings.sections.${category === 'quote_packs' ? 'quote' : 'background'}`;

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
          title={t(`${section}.suggested_packs_title`)}
          subtitle={t(`${section}.suggested_packs_subtitle`)}
        />
        <Action>
          <Button
            type="settings"
            onClick={() => navigate(`/discover/${category}`)}
            icon={<MdExplore />}
            label={t(`${section}.explore_all`)}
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
