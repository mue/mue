export const packPath = (parent: string, id: string) => `${parent}/${encodeURIComponent(id)}`;

export function packFromPath(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
