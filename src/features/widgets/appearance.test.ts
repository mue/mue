import { describe, expect, it } from 'vitest';

import { pageSurface, type Surface } from '@/features/settings/surface';
import { pageVars, readableOn, surfaceVars, widgetVars } from '@/features/widgets/appearance';

const withSurface = (changes: Partial<Surface>) => surfaceVars({ ...pageSurface, ...changes });

describe('appearance', () => {
  it('leaves widgets as they were until something is changed', () => {
    expect(pageVars(pageSurface)).toEqual({});
    expect(widgetVars({ colour: '', surface: { custom: false, ...pageSurface } })).toEqual({});
  });

  it('ignores the surface of a widget that follows the page', () => {
    const surface = { custom: false, ...pageSurface, background: 'none' as const };

    expect(widgetVars({ surface })).toEqual({});
  });

  it('shows white text without a background', () => {
    expect(withSurface({ background: 'none' })).toMatchObject({
      '--glass': 'transparent',
      '--glass-border': '0px',
      '--glass-foreground': '#ffffff',
    });
  });

  it('returns to the theme when a widget has glass on a page without backgrounds', () => {
    expect(withSurface({})).toMatchObject({
      '--glass-foreground': 'var(--glass-ink)',
      '--glass-ring': 'var(--glass-edge)',
    });
  });

  it('picks text that can be read on the background', () => {
    expect(readableOn('#ffee00')).toBe('#000000');
    expect(readableOn('#fff')).toBe('#000000');
    expect(readableOn('#102030')).toBe('#ffffff');
    expect(readableOn('rgb(250, 250, 250)')).toBe('#000000');
  });

  it('lets a chosen text colour win over the background', () => {
    const surface = { custom: true, ...pageSurface, colour: '#ffffff' };

    expect(widgetVars({ colour: '#ff0000', surface })).toMatchObject({
      '--glass-foreground': '#ff0000',
      color: '#ff0000',
    });
  });

  it('never lets a colour from a link load something', () => {
    const colour = 'url(https://example.com/track.png)';

    expect(JSON.stringify(withSurface({ colour, borderColour: colour }))).not.toContain('url');
    expect(widgetVars({ colour })).toEqual({});
  });

  it('keeps amounts from a link within what the settings allow', () => {
    expect(withSurface({ radius: 1e9, blur: -4, border: 500 })).toMatchObject({
      '--glass-radius': '60px',
      '--glass-blur': '0px',
      '--glass-border': '10px',
    });
  });
});
