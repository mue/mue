import type { VectorTile } from '@mapbox/vector-tile';
import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';

import { loadTile, loadTileTemplate } from '@/features/background/api/map/tiles';
import type { TilePlace } from '@/features/background/api/map/view';

const TEMPLATE_LASTS = 60 * 60 * 1000;

const allOrNone = (results: UseQueryResult<VectorTile>[]) => {
  const tiles = results.flatMap(({ data }) => data ?? []);

  return results.length > 0 && tiles.length === results.length ? tiles : null;
};

export function useMapTiles(places: TilePlace[]) {
  const { data: template } = useQuery({
    queryKey: ['map', 'template'],
    queryFn: ({ signal }) => loadTileTemplate(signal),
    staleTime: TEMPLATE_LASTS,
  });

  return useQueries({
    queries: (template ? places : []).map((place) => ({
      queryKey: ['map', 'tile', template, place.x, place.y],
      queryFn: ({ signal }: { signal: AbortSignal }) => loadTile(template!, place, signal),
      staleTime: Infinity,
    })),
    combine: allOrNone,
  });
}
