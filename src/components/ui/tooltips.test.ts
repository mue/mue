import { globSync, readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

const WITHOUT_TOOLTIP = new Set([
  'src/components/settings/controls/chip-select.tsx',
  'src/components/settings/controls/colour-picker.tsx',
  'src/components/ui/switch.tsx',
  'src/features/background/options/gradient-bar.tsx',
  'src/features/quicklinks/components/links-popup.tsx',
  'src/features/todo/todo-row.tsx',
  'src/features/widgets/components/button-widget.tsx',
  'src/features/widgets/editor/editor.tsx',
  'src/features/widgets/editor/move-handle.tsx',
  'src/features/widgets/editor/position-rows.tsx',
  'src/features/widgets/editor/widget-box.tsx',
]);

const files = globSync('src/**/*.tsx').map((file) => ({
  file: file.replaceAll('\\', '/'),
  source: readFileSync(file, 'utf8'),
}));

const namedButtons = /<button\b(?:[^>]|=>)*?aria-label=/g;

it('gives every button that only has a hidden name a tooltip', () => {
  const missing = files.flatMap(({ file, source }) =>
    WITHOUT_TOOLTIP.has(file)
      ? []
      : [...source.matchAll(namedButtons)]
          .filter(({ index }) => !/<Hint\b(?:[^>]|=>)*>\s*$/.test(source.slice(0, index)))
          .map(({ index }) => `${file}:${source.slice(0, index).split('\n').length}`),
  );

  expect(missing).toEqual([]);
});

it('never hides the pointer of something that is disabled', () => {
  const hidden = files.filter(({ source }) =>
    /(aria-disabled|disabled):pointer-events-none/.test(source),
  );

  expect(hidden.map(({ file }) => file)).toEqual([]);
});
