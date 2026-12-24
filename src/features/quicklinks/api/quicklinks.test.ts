import { beforeEach, describe, expect, it } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { IconService } from '@/features/quicklinks/api/icon-service';
import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/quicklinks-utils';

beforeEach(() => resetStorage());

describe('IconService', () => {
  it('builds the provider chain from the domain', () => {
    expect(IconService.getIconUrl({ url: 'https://www.github.com/mue' })).toEqual([
      'https://icon.horse/icon/github.com',
      'https://www.google.com/s2/favicons?domain=github.com&sz=128',
      'https://icons.duckduckgo.com/ip3/github.com.ico',
    ]);
  });

  it('prefers uploaded and custom icons, and has none for emoji or letters', () => {
    expect(IconService.getIconUrl({ iconType: 'custom_upload', iconData: 'data:x' })).toBe(
      'data:x',
    );

    expect(IconService.getIconUrl({ iconType: 'custom_url', icon: ' https://a.png ' })).toBe(
      'https://a.png',
    );

    expect(IconService.getIconUrl({ iconType: 'emoji', icon: 'x' })).toBeNull();
    expect(IconService.getIconUrl({ iconType: 'letter', url: 'a.com' })).toBeNull();
  });

  it('gives each letter a stable colour', () => {
    expect(IconService.generateLetterAvatar('github')).toEqual({
      letter: 'G',
      backgroundColor: '#34495e',
    });
  });
});

describe('quick link storage', () => {
  it('reads and writes the links setting', () => {
    expect(readQuicklinks()).toEqual([]);
    writeQuicklinks([{ name: 'A', url: 'a.com' }]);
    expect(readQuicklinks()).toEqual([{ name: 'A', url: 'a.com' }]);
  });
});
