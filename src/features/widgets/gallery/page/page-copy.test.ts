import { afterEach, expect, it } from 'vitest';

import { copyOfPage } from '@/features/widgets/gallery/page/page-copy';

afterEach(() => document.body.replaceChildren());

it('copies the page as it looks, without anything that loads, runs or clashes', () => {
  document.body.innerHTML = `
    <div id="widgets" class="invisible" style="color: red">
      <div data-widget="notes"><textarea id="note"></textarea></div>
      <input type="radio" name="side" checked />
      <iframe src="https://example.com"></iframe>
      <svg><mask id="cut"></mask></svg>
    </div>`;

  const page = document.getElementById('widgets')!;

  page.querySelector('textarea')!.value = 'Buy milk';

  const copy = copyOfPage()!;

  document.body.append(copy);

  expect(copy.querySelector('textarea')!.value).toBe('Buy milk');
  expect(copy.querySelector('[data-widget="notes"]')).not.toBeNull();
  expect(copy.querySelector<HTMLElement>('.widgets-copy')!.style.color).toBe('red');
  expect(copy.querySelector('.invisible')).toBeNull();

  expect(copy.querySelector('iframe')).toBeNull();
  expect(copy.querySelector('#cut')).not.toBeNull();
  expect(document.querySelectorAll('#note, #widgets')).toHaveLength(2);
  expect(page.querySelector<HTMLInputElement>('[type="radio"]')!.checked).toBe(true);
});

it('has nothing to copy without a page', () => {
  expect(copyOfPage()).toBeNull();
});
