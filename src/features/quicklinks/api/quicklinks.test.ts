import { beforeEach, describe, expect, it } from 'vitest';
import { IconService } from '@/features/quicklinks/api/icon-service';
import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/quicklinks-utils';
import { clearSettings, setRawSetting } from '@/lib/settings';

beforeEach(() => clearSettings());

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
  it('falls back to an empty list for missing or corrupt data', () => {
    expect(readQuicklinks()).toEqual([]);
    setRawSetting('quicklinks', '{bad');
    expect(readQuicklinks()).toEqual([]);
    setRawSetting('quicklinks', '{"a":1}');
    expect(readQuicklinks()).toEqual([]);
  });

  it('only writes arrays', () => {
    expect(writeQuicklinks([{ name: 'A', url: 'a.com' }])).toBe(true);
    expect(readQuicklinks()).toEqual([{ name: 'A', url: 'a.com' }]);
    expect(writeQuicklinks('nope' as never)).toBe(false);
  });
});
