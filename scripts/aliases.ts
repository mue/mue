import path from 'node:path';

export const aliases: Record<string, string> = {
  '@': path.resolve(import.meta.dirname, '../src'),
};

export const outsideMue = /\/node_modules\/(?!@mue\/(?:ui|widget-kit)\/)/;
