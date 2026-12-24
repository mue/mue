import { useSetting } from '@/lib/settings';

import { textureStyle } from '@/features/background/media/texture';

export function TextureLayer() {
  const texture = useSetting('background.texture');
  const amount = useSetting('background.textureAmount');
  const style = textureStyle(texture, amount);

  return style && <span className="pointer-events-none absolute inset-0 block" style={style} />;
}
