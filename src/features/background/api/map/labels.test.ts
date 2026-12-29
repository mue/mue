import { describe, expect, it } from 'vitest';

import { placeLabels, placeOf, type Place } from '@/features/background/api/map/labels';

const area = { width: 320, height: 170 };
const measure = () => 60;

const city = (name: string, x: number, y: number, rank = 5): Place => {
  return placeOf({ class: 'city', name, rank }, x, y)!;
};

const namesOf = (places: Place[]) => places.map(({ lines }) => lines[0]);

describe('placeOf', () => {
  it('keeps the local name under the Latin one', () => {
    const place = placeOf({ class: 'city', 'name:latin': 'Kyiv', 'name:nonlatin': 'Київ' }, 0, 0);

    expect(place?.lines).toEqual(['Kyiv', 'Київ']);
  });

  it('leaves out suburbs and places without a name', () => {
    expect(placeOf({ class: 'suburb', name: 'Soho' }, 0, 0)).toBeNull();
    expect(placeOf({ class: 'city' }, 0, 0)).toBeNull();
  });
});

describe('placeLabels', () => {
  it('gives room to the more important place', () => {
    const places = [city('Small', 100, 80, 9), city('Big', 100, 80, 1), city('Also', 100, 80, 3)];

    expect(namesOf(placeLabels(places, measure, area, []))).toEqual(['Big', 'Also']);
  });

  it('goes below the point when above is taken', () => {
    const reserved = [{ left: 0, top: 0, right: 320, bottom: 80 }];
    const [label] = placeLabels([city('Under', 100, 80)], measure, area, reserved);

    expect(label?.top).toBeGreaterThan(80);
  });

  it('leaves out names that would be cut off', () => {
    expect(placeLabels([city('Edge', 5, 80)], measure, area, [])).toEqual([]);
  });
});
