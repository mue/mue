const RESIZED = 'images.unsplash.com';

export function smallImage(url: string, width: number) {
  if (!URL.canParse(url)) {
    return url;
  }

  const address = new URL(url);

  if (address.hostname !== RESIZED) {
    return url.replace('//cdn.muetab.com/img/fhd/', '//cdn.muetab.com/img/hd/');
  }

  address.searchParams.set('w', String(width));
  address.searchParams.set('q', '75');
  address.searchParams.set('auto', 'format');
  return address.href;
}
