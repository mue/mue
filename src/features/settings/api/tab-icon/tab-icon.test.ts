import { expect, it } from 'vitest';

import { applyTabIcon, TAB_ICONS, tabIconAddress } from '@/features/settings/api/tab-icon/tab-icon';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

const drawn = (text: string) => {
  const [type, picture = ''] = tabIconAddress(text).split(/,(.*)/s);
  const page = new DOMParser().parseFromString(decodeURIComponent(picture), 'image/svg+xml');
  const element = page.querySelector('text');

  return { type, text: element?.textContent, size: Number(element?.getAttribute('font-size')) };
};

it('takes an image or a short text and nothing else', () => {
  expect(tabIconAddress(PNG)).toBe(PNG);
  expect(drawn('🦊')).toMatchObject({ type: 'data:image/svg+xml', text: '🦊' });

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

it('draws text as it was written, small enough to fit', () => {
  expect(drawn('<b>&"').text).toBe('<b>&"');
  expect(drawn('👨‍👩‍👧‍👦').size).toBe(drawn('🦊').size);
  expect(drawn('Work').size).toBeLessThan(drawn('W').size);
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
