export function safeParseJSON<T>(
  key: string,
  fallback: T | null = null,
  reinitialize = false,
): T | null {
  const item = localStorage.getItem(key);
  if (item === null || item === 'null') return fallback;

  try {
    return (JSON.parse(item) as T | null) ?? fallback;
  } catch {
    if (reinitialize && fallback !== null) localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
}
