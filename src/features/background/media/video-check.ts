const VIDEO_PREFIXES = ['data:video/', 'video/'];
const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.ogg'];

export default function videoCheck(urlOrMimeType?: string | null) {
  if (!urlOrMimeType) {
    return false;
  }

  const [address = ''] = urlOrMimeType.split('?');

  return (
    VIDEO_PREFIXES.some((prefix) => urlOrMimeType.startsWith(prefix)) ||
    VIDEO_EXTENSIONS.some((extension) => address.endsWith(extension))
  );
}
