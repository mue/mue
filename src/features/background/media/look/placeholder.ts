import type { CSSProperties } from 'react';

import { generateBlurHashDataUrl } from '@/features/background/media/files/blur-hash';
import type { PhotoInfo } from '@/features/background/media/look/transition';

export function placeholderOf(info?: PhotoInfo): { image: string } | { paint: string } | null {
  const image = info?.blur_hash ? generateBlurHashDataUrl(info.blur_hash) : null;

  if (image) {
    return { image };
  }

  return info?.colour ? { paint: info.colour } : null;
}

export function backdropOf(info?: PhotoInfo): CSSProperties {
  const placeholder = placeholderOf(info) ?? { paint: '#000' };

  return 'image' in placeholder
    ? {
        backgroundImage: `url(${JSON.stringify(placeholder.image)})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : { background: placeholder.paint };
}
