const DATA_URL = /^data:([^,]*?)(;base64)?,/i;

export const isDataUrl = (value: unknown): value is string => {
  return typeof value === 'string' && DATA_URL.test(value);
};

export function blobOf(dataUrl: string) {
  const [start = '', type = '', base64] = DATA_URL.exec(dataUrl.slice(0, 200)) ?? [];
  const content = dataUrl.slice(start.length);

  if (!start) {
    throw new Error('Not a data URL');
  }

  if (!base64) {
    return new Blob([decodeURIComponent(content)], { type });
  }

  const binary = atob(content);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type });
}
