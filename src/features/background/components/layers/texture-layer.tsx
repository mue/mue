import { useSetting } from '@/lib/settings';

import { textureStyle } from '@/features/background/media/look/texture';

export function TextureLayer() {
  const texture = useSetting('background.texture');
  const amount = useSetting('background.textureAmount');
  const size = useSetting('background.textureSize');

  const style = textureStyle(texture, amount, size);

  return style && <span className="pointer-events-none absolute inset-0 block" style={style} />;
}
