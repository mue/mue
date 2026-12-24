import { globSync, readFileSync } from 'node:fs';

import { cleanStyles } from '@mue/widget-kit/setup';
import { expect, it } from 'vitest';

import { PARTS } from '@/features/widgets/parts';

const sources = globSync('src/features/**/*.tsx')
  .map((file) => file.replaceAll('\\', '/'))
  .map((file) => [file, readFileSync(file, 'utf8')] as const);

const FOLDERS: Record<string, string[]> = {
  date: ['time'],
  photoInfo: ['background'],
  quoteInfo: ['quote'],
  notes: ['notes', 'widgets/components'],
  todo: ['todo', 'widgets/components'],
  countdown: ['countdown', 'widgets/components'],
  pomodoro: ['pomodoro', 'widgets/components'],
  news: ['news', 'widgets/components'],
  custom: ['custom', 'widgets/components'],
};

const named = Object.entries(PARTS).flatMap(([type, parts]) => parts.map((part) => [type, part]));

it.each(named)('%s still has the part %s, which people style', (type, part) => {
  const folders = (FOLDERS[type!] ?? [type!]).map((folder) => `src/features/${folder}/`);
  const markup = sources.filter(([file]) => folders.some((folder) => file.startsWith(folder)));

  const written = [`data-part="${part}"`, `'data-part': '${part}'`];

  expect(markup.some(([, source]) => written.some((text) => source.includes(text)))).toBe(true);

  const rule = `[data-widget-type="${type}"] [data-part="${part}"] { color: red; }`;

  expect(cleanStyles(rule).styles).toBe(rule);
});
