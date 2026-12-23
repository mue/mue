import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { loadBackground } from '@/features/background/api/background-loader';
import {
  describeHidden,
  hidePhoto,
  photoKey,
  showPhotosAgain,
} from '@/features/background/api/hidden-photos';
import type { Info } from '@/features/background/components/photo-info';
import { backgroundState, shownBackground } from '@/features/background/state';
import { install } from '@/features/marketplace/api/install';

const photo = (name: string, extra = {}) => ({
  photographer: 'P',
  location: name,
  url: { default: `https://img/${name}.jpg` },
  ...extra,
});

const show = async () => {
  const data = await loadBackground();

  shownBackground.setState({ data });
  return data!.photoInfo as Info;
};

const other = (name: unknown) => (name === 'Agra' ? 'Whitby' : 'Agra');

beforeEach(() => {
  resetStorage();
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}')));

  install('photos', {
    id: 'pack',
    name: 'pack',
    type: 'photos',
    photos: [photo('Agra'), photo('Whitby')],
  });
});

describe('hiding a photo', () => {
  it('never picks it again, remembers what it was and brings it straight back on undo', async () => {
    const info = await show();
    const undo = hidePhoto(info);

    for (let turn = 0; turn < 10; turn += 1) {
      expect((await show()).location).toBe(other(info.location));
    }

    const [key] = getSetting('background.exclude');

    expect(describeHidden(key!, backgroundState.getState().hidden[key!])).toMatchObject({
      kind: 'photo',
      title: info.location,
      credit: 'P',
      url: info.url,
    });

    undo?.();
    expect(getSetting('background.exclude')).toEqual([]);
    expect((await show()).location).toBe(info.location);
    expect(backgroundState.getState().returning).toBeNull();
  });

  it('stops a favourite being the favourite, and makes it one again on undo', async () => {
    const info = await show();
    const favourite = {
      type: 'photo_pack',
      url: 'data:image/png;base64,abc',
      original: info.url,
      location: info.location as string,
    };

    backgroundState.setState({ favourite });

    const pinned = await show();
    const undo = hidePhoto(pinned);

    expect(photoKey(pinned)).toBe(info.url);
    expect(backgroundState.getState().favourite).toBeNull();
    expect((await show()).location).toBe(other(info.location));

    undo?.();
    expect(backgroundState.getState().favourite).toEqual(favourite);
    expect(getSetting('background.exclude')).toEqual([]);
  });
});

describe('showing hidden photos again', () => {
  it('brings back one or all of them, and undoes that', () => {
    setSetting('background.exclude', ['1', '2', '3']);
    showPhotosAgain(['2']);
    expect(getSetting('background.exclude')).toEqual(['1', '3']);

    const undo = showPhotosAgain(['1', '3']);

    expect(getSetting('background.exclude')).toEqual([]);
    undo();
    expect(getSetting('background.exclude')).toEqual(['1', '3']);
  });

  it('describes keys kept by older versions', () => {
    expect(describeHidden('https://img/Agra.jpg')).toMatchObject({ title: 'Agra', kind: 'photo' });
    expect(describeHidden('https://img/x.jpg')).toMatchObject({ url: 'https://img/x.jpg' });
    expect(describeHidden('197')).toEqual({ key: '197', kind: 'photo' });
    expect(describeHidden('animals')).toEqual({ key: 'animals', kind: 'category' });
  });

  it('keeps out photos of a hidden category', async () => {
    install('photos', {
      id: 'zoo',
      name: 'zoo',
      type: 'photos',
      photos: [photo('Zoo', { category: 'animals' })],
    });

    backgroundState.setState({ waitingPack: null });
    setSetting('background.exclude', ['animals']);

    for (let turn = 0; turn < 10; turn += 1) {
      expect((await show()).location).not.toBe('Zoo');
    }
  });
});
