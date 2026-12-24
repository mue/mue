export function saveFile(data: unknown, filename = 'file', type = 'text/json') {
  const content = typeof data === 'object' ? JSON.stringify(data, undefined, 4) : String(data);
  const link = document.createElement('a');

  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = filename;
  link.dataset.downloadurl = [type, link.download, link.href].join(':');
  link.click();
}
