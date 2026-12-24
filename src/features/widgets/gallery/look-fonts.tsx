import { useQuery } from '@tanstack/react-query';

import { useOffline } from '@/hooks/use-offline';

const PREFIX = 'Look ';
const WEIGHTS = 'wght@400;500';

export const lookFont = (family: string) => {
  return `'${PREFIX}${family}', 'Lexend Deca', sans-serif`;
};

function addressOf(families: string[], names: string[]) {
  const fonts = families.map((family) => `family=${encodeURIComponent(family)}:${WEIGHTS}`);
  const letters = [...new Set(names.join(''))].toSorted().join('');

  return `https://fonts.googleapis.com/css2?${fonts.join('&')}&text=${encodeURIComponent(letters)}&display=swap`;
}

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
  const url = addressOf(families, names);

  const { data } = useQuery({
    queryKey: ['look-fonts', url],
    queryFn: ({ signal }) => fetchFonts(url, signal),
    enabled: !offline,
    staleTime: Infinity,
  });

  return data ? <style>{data}</style> : null;
}
