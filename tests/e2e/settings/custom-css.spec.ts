import { expect, type Page, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const css = async (page: Page) => (await stored(page, 'settings:app'))?.customCss;

async function openEditor(page: Page) {
  await openWith(page, ready, '#/settings/general/custom-css');

  const editor = page.getByRole('textbox', { name: 'Custom CSS' });

  await expect(editor).toBeVisible();
  return editor;
}

test('indents with Tab while writing, and keeps undo', async ({ page }) => {
  const editor = await openEditor(page);

  await editor.click();
  await editor.pressSequentially('a {');
  await page.keyboard.press('Enter');
  await editor.pressSequentially('color: red;');
  await page.keyboard.press('Enter');
  await editor.pressSequentially('}');

  await expect(editor).toHaveValue('a {\n  color: red;\n}');

  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Tab');
  await expect(editor).toHaveValue('  a {\n    color: red;\n  }');
  await expect.poll(() => css(page)).toBe('  a {\n    color: red;\n  }');

  await page.keyboard.press('ControlOrMeta+z');
  await expect(editor).toHaveValue('a {\n  color: red;\n}');
  await expect.poll(() => css(page)).toBe('a {\n  color: red;\n}');

  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(editor).toHaveValue('a {\n  color: red;\n}');
  await expect(editor).toBeFocused();
});

test('lets the keyboard leave, and never traps someone passing through', async ({ page }) => {
  const editor = await openEditor(page);

  await editor.click();
  await page.keyboard.press('Tab');
  await expect(editor).toHaveValue('  ');
  await expect(editor).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(editor).not.toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(editor).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(editor).not.toBeFocused();

  await page.keyboard.press('Tab');
  await expect(editor).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(editor).not.toBeFocused();
  await expect(editor).toHaveValue('  ');

  await editor.click();
  await page.keyboard.press('Tab');
  await expect(editor).toHaveValue('    ');
});
