export const RANGES = ['today', 'week', 'month', 'year'] as const;
export type Range = (typeof RANGES)[number];

export function periodEdges(range: Range, now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  const edges = (periods: number, edge: (index: number) => Date) => {
    return Array.from({ length: periods + 1 }, (_, index) => edge(index).getTime());
  };

  switch (range) {
    case 'today':
      return edges(24, (index) => new Date(year, month, day, index));
    case 'week':
      return edges(7, (index) => new Date(year, month, day - 6 + index));
    case 'month':
      return edges(30, (index) => new Date(year, month, day - 29 + index));
    default:
      return edges(12, (index) => new Date(year, month - 11 + index, 1));
  }
}

export function countPerPeriod(timestamps: number[], edges: number[]) {
  return edges.slice(0, -1).map((start, index) => {
    const end = edges[index + 1]!;

    return timestamps.filter((timestamp) => timestamp >= start && timestamp < end).length;
  });
}
