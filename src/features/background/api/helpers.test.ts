import { describe, expect, it } from 'vitest';
import { isValidUrl } from '@/utils/is-valid-url';
import { randomColourStyleBuilder } from '@/features/background/api/random-colour';
import videoCheck from '@/features/background/api/video-check';

describe('videoCheck', () => {
  it('recognises video urls and mime types', () => {
    for (const value of ['data:video/mp4;base64,x', 'video/webm', 'a.mp4', 'b.webm', 'c.ogg']) {
      expect(videoCheck(value)).toBe(true);
    }
    for (const value of ['a.jpg', 'image/png', '', null, undefined]) {
      expect(videoCheck(value)).toBe(false);
    }
  });
});

describe('randomColourStyleBuilder', () => {
  it('builds a solid colour or a gradient', () => {
    expect(randomColourStyleBuilder('random_colour').style).toMatch(/^background:#[0-9a-f]{6};$/);
    expect(randomColourStyleBuilder('random_gradient').style).toMatch(
      /^background:linear-gradient\(to [a-z ]+, #[0-9a-f]{6}, #[0-9a-f]{6}\);$/,
    );
  });
});

describe('isValidUrl', () => {
  it('accepts http and https urls only', () => {
    expect(isValidUrl('https://muetab.com/path?x=1')).toBe(true);
    expect(isValidUrl('http://example.org')).toBe(true);
    expect(isValidUrl('example.org')).toBe(false);
    expect(isValidUrl('ftp://example.org')).toBe(false);
    expect(isValidUrl('see https://example.org')).toBe(false);
    expect(isValidUrl('javascript:alert("https://example.org")')).toBe(false);
  });
});
