import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import names from '../src/features/settings/api/look/font-names.json';

const SHIPPED = 'Lexend Deca';
const COPYRIGHT_AND_LICENCE = '0,13,14';

const folder = resolve(import.meta.dirname, '../src/assets/font-previews');
const downloads = await mkdtemp(join(tmpdir(), 'mue-fonts-'));

async function download(name: string) {
  const styles = await fetch(
    `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}`,
  );

  const [, address] = /url\(([^)]+\.ttf)\)/.exec(await styles.text()) ?? [];

  if (!address) {
    throw new Error(`Google Fonts has no file for ${name}`);
  }

  const file = join(downloads, `${name}.ttf`);

  const font = await fetch(address);

  await writeFile(file, Buffer.from(await font.arrayBuffer()));
  return file;
}

for (const file of await readdir(folder)) {
  await rm(join(folder, file));
}

for (const name of names.filter((font) => font !== SHIPPED)) {
  const font = await download(name);
  const output = join(folder, `${name.toLowerCase().replaceAll(' ', '-')}.woff2`);

  execFileSync('uvx', [
    ...['--from', 'fonttools[woff]', 'pyftsubset', font],
    `--text=${name}`,
    `--name-IDs=${COPYRIGHT_AND_LICENCE}`,
    '--layout-features=kern',
    '--no-hinting',
    '--desubroutinize',
    '--flavor=woff2',
    `--output-file=${output}`,
  ]);
}

await rm(downloads, { recursive: true });
console.log(`Made ${names.length - 1} previews`);
