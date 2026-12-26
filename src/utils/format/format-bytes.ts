const UNITS = ['Bytes', 'KB', 'MB', 'GB'];

export function formatBytes(bytes: number | null | undefined) {
  if (bytes === 0) {
    return '0 Bytes';
  }

  if (!bytes) {
    return 'Unknown';
  }

  const step = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${Math.round((bytes / 1024 ** step) * 10) / 10} ${UNITS[step]}`;
}
