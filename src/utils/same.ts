const sorted = (_key: string, value: unknown) => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1)))
    : value;
};

export const stable = (value: unknown) => JSON.stringify(value, sorted) ?? '';

export const same = (a: unknown, b: unknown) => a === b || stable(a) === stable(b);
