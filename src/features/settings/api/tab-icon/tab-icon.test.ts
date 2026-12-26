import { beforeEach, expect, it, vi } from 'vitest';

import { applyTabIcon, TAB_ICONS, tabIconAddress } from '@/features/settings/api/tab-icon/tab-icon';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const DRAWN = 'data:image/png;base64,drawn';

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(DRAWN);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: () => ({ width: 10 }),
    translate: () => {},
    scale: () => {},
    fillText: () => {},
  } as never);
});

it('takes an image or a short text and nothing else', () => {
  expect(tabIconAddress(PNG)).toBe(PNG);
  expect(tabIconAddress('🦊')).toBe(DRAWN);

  for (const value of [
    '',
    ' ',
    'https://example.com/icon.png',
    'javascript:alert(document.domain)',
    'data:text/html;base64,AAAA',
    'data:image/png;base64,AAAA"><script>',
    'data:,x',
  ]) {
    expect(tabIconAddress(value)).toBe('');
  }
});

it('changes the icon of the page and goes back to the one of Mue', () => {
  document.head.innerHTML = '<link rel="icon" type="image/png" href="https://mue.test/icon.png">';
  const icon = document.querySelector('link')!;

  applyTabIcon('custom', '');
  expect(icon.href).toBe('https://mue.test/icon.png');
  applyTabIcon('custom', PNG);
  expect(icon.href).toBe(PNG);
  applyTabIcon('custom', 'https://example.com/icon.png');
  expect(icon.href).toBe('https://mue.test/icon.png');

  applyTabIcon('christmas', PNG);
  expect(icon.getAttribute('href')).toBe(TAB_ICONS.christmas);
  applyTabIcon('mue', PNG);
  expect(icon.href).toBe('https://mue.test/icon.png');
  applyTabIcon('constructor' as never, PNG);
  expect(icon.href).toBe('https://mue.test/icon.png');
});
