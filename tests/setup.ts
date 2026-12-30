import { Blob as NodeBlob, File as NodeFile } from 'node:buffer';

import { vi } from 'vitest';

class NodeFileReader {
  result: string | null = null;
  error: unknown = null;
  onload = () => {};
  onerror = () => {};

  readAsDataURL(file: NodeBlob) {
    file.arrayBuffer().then(
      (buffer) => {
        this.result = `data:${file.type};base64,${Buffer.from(buffer).toString('base64')}`;
        this.onload();
      },
      (error: unknown) => {
        this.error = error;
        this.onerror();
      },
    );
  }
}

Object.assign(globalThis, { Blob: NodeBlob, File: NodeFile, FileReader: NodeFileReader });

vi.mock('@/features/background/api/packs/avif', () => ({ supportsAvif: async () => true }));
