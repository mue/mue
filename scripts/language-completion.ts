import path from 'node:path';

import type { Plugin } from 'vite';

import { completionOf } from './completion.ts';

const MODULE = 'virtual:language-completion';
const RESOLVED = `\0${MODULE}`;

export function languageCompletion(): Plugin {
  const locales = path.resolve(import.meta.dirname, '../src/i18n/locales');

  return {
    name: 'mue-language-completion',
    resolveId: (id) => (id === MODULE ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) {
        return undefined;
      }

      return `export default ${JSON.stringify(completionOf(locales))};`;
    },
  };
}
