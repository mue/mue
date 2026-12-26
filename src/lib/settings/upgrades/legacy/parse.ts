export function parse<T>(raw: string | undefined, fallback: T): T {
  if (raw === undefined) {
    return fallback;
  }

  try {
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function parseList<T>(raw: string | undefined, fallback: T[] = []): T[] {
  const list = parse<unknown>(raw, fallback);

  return Array.isArray(list) ? list.filter((entry) => entry !== null) : fallback;
}

export function parseRecord<T>(raw: string | undefined): Record<string, T> {
  const record = parse<unknown>(raw, {});

  return typeof record === 'object' && !Array.isArray(record) ? (record as Record<string, T>) : {};
}
