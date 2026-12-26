import type { CustomBackground } from '@/features/background/api/own-photos/custom-background-db';

type Compare = (a: CustomBackground, b: CustomBackground) => number;

const compare: Record<string, Compare> = {
  date_asc: (a, b) => (a.uploadDate || 0) - (b.uploadDate || 0) || (a.id ?? 0) - (b.id ?? 0),
  date_desc: (a, b) => (b.uploadDate || 0) - (a.uploadDate || 0) || (b.id ?? 0) - (a.id ?? 0),
  name_asc: (a, b) => (a.name || '').localeCompare(b.name || ''),
  name_desc: (a, b) => (b.name || '').localeCompare(a.name || ''),
  size_asc: (a, b) => (a.fileSize || 0) - (b.fileSize || 0),
  size_desc: (a, b) => (b.fileSize || 0) - (a.fileSize || 0),
};

export const sortBackgrounds = (backgrounds: CustomBackground[], sort: string) => {
  return backgrounds.toSorted(compare[sort] ?? (() => 0));
};

export function nextInOrder(backgrounds: CustomBackground[], sort: string, shown?: number) {
  const sorted = sortBackgrounds(backgrounds, sort);
  const index = sorted.findIndex(({ id }) => id === shown);

  return sorted[(index + 1) % sorted.length]!;
}
