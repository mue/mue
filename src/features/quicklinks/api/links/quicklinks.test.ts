import { beforeEach, describe, expect, it } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { IconService } from '@/features/quicklinks/api/icons/icon-service';
import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/links/quicklinks-utils';

beforeEach(() => resetStorage());

describe('IconService', () => {
  it('uses uploaded and custom icons, and has none for the rest', () => {
    expect(IconService.getChosenIcon({ iconType: 'custom_upload', iconData: 'data:x' })).toBe(
      'data:x',
    );

    expect(IconService.getChosenIcon({ iconType: 'custom_url', icon: ' https://a.png ' })).toBe(
      'https://a.png',
    );

    expect(IconService.getChosenIcon({ iconType: 'emoji', icon: 'x' })).toBeNull();
    expect(IconService.getChosenIcon({ iconType: 'auto' })).toBeNull();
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
