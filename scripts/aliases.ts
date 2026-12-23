import path from 'node:path';

export const aliases: Record<string, string> = {
  '@': path.resolve(import.meta.dirname, '../src'),
  html2canvas: path.resolve(import.meta.dirname, 'html2canvas-stub.ts'),
};

export const outsideMue = /\/node_modules\/(?!@mue\/(?:ui|widget-kit)\/)/;
