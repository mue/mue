const KEEP_FOR = 60_000;

function contentOf(data: unknown) {
  if (data instanceof Blob) {
    return data;
  }

  return typeof data === 'object' ? JSON.stringify(data, undefined, 4) : String(data);
}

export function saveFile(data: unknown, filename = 'file', type = 'text/json') {
  const link = document.createElement('a');
  const address = URL.createObjectURL(new Blob([contentOf(data)], { type }));

  link.href = address;
  link.download = filename;
  link.dataset.downloadurl = [type, link.download, address].join(':');
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), KEEP_FOR);
}
