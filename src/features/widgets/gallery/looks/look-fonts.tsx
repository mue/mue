import { useQuery } from '@tanstack/react-query';

import { useOffline } from '@/hooks/use-offline';
import { useSetting } from '@/lib/settings';

import { fontAddress } from '@/features/settings/api/look/fonts';

const PREFIX = 'Look ';
const STYLES = 'wght@400;500';

export const lookFont = (family: string) => {
  return `'${PREFIX}${family}', 'Lexend Deca', sans-serif`;
};

async function fetchFonts(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Could not load the fonts: ${response.status}`);
  }

  const css = await response.text();

  return css.replaceAll("font-family: '", `font-family: '${PREFIX}`);
}

export function LookFonts({ families, names }: { families: string[]; names: string[] }) {
  const offline = useOffline();
  const source = useSetting('app.fontSource');

  const letters = [...new Set(names.join(''))].toSorted().join('');
  const url = fontAddress(source, families, { styles: STYLES, letters });

  const { data } = useQuery({
    queryKey: ['look-fonts', url],
    queryFn: ({ signal }) => fetchFonts(url, signal),
    enabled: !offline,
    staleTime: Infinity,
  });

  return data ? <style>{data}</style> : null;
}
