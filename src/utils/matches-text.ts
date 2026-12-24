export const matchesText = (query: string, ...texts: (string | undefined)[]) => {
  const needle = query.trim().toLowerCase();

  return texts.some((text) => text?.toLowerCase().includes(needle));
};
