import path from 'node:path';

const src = path.resolve(import.meta.dirname, '../src');

/** Import aliases shared by the extension (WXT) and web (Vite) builds. */
export const aliases: Record<string, string> = {
  '@': src,
  i18n: path.join(src, 'i18n'),
  components: path.join(src, 'components'),
  contexts: path.join(src, 'contexts'),
  hooks: path.join(src, 'hooks'),
  assets: path.join(src, 'assets'),
  config: path.join(src, 'config'),
  features: path.join(src, 'features'),
  lib: path.join(src, 'lib'),
  scss: path.join(src, 'scss'),
  translations: path.join(src, 'i18n/locales'),
  utils: path.join(src, 'utils'),
};
