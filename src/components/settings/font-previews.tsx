import { fontStack, isOnDevice } from '@/features/settings/api/look/fonts';

const FOLDER = '../../assets/font-previews/';
const PREFIX = 'Preview ';

const files = import.meta.glob<string>('../../assets/font-previews/*.woff2', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});

const fileFor = (family: string) => {
  return files[`${FOLDER}${family.toLowerCase().replaceAll(' ', '-')}.woff2`];
};

export const previewStack = (family: string) => {
  return isOnDevice(family) || !fileFor(family) ? fontStack(family) : fontStack(PREFIX + family);
};

const facesOf = (families: string[]) => {
  return families
    .filter(fileFor)
    .map((family) => {
      return `@font-face { font-family: '${PREFIX}${family}'; font-display: swap; src: url('${fileFor(family)}') format('woff2'); }`;
    })
    .join('\n');
};

export function FontPreviews({ families }: { families: string[] }) {
  return (
    <style href="font-previews" precedence="default">
      {facesOf(families)}
    </style>
  );
}
