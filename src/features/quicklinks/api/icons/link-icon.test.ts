import { expect, it } from 'vitest';

import { chosenIcon, letterAvatar } from '@/features/quicklinks/api/icons/link-icon';

it('uses uploaded and custom icons, and has none for the rest', () => {
  expect(chosenIcon({ iconType: 'custom_upload', iconData: 'data:x' })).toBe('data:x');

  expect(chosenIcon({ iconType: 'custom_url', icon: ' https://a.png ' })).toBe('https://a.png');

  expect(chosenIcon({ iconType: 'emoji', icon: 'x' })).toBeNull();
  expect(chosenIcon({ iconType: 'auto' })).toBeNull();
});

it('gives each letter a stable colour', () => {
  expect(letterAvatar('github')).toEqual({
    letter: 'G',
    backgroundColor: '#34495e',
  });
});
