import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting, updateSetting } from '@/lib/settings';
import { mergeLists } from '@/lib/settings/sync/merge';
import { resetStorage } from '@/lib/storage/persisted';

import { addGroup, removeGroup, renameGroup } from '@/features/quicklinks/api/links/groups';
import { byGroup } from '@/features/quicklinks/api/links/shown-order';
import { quicklinksSettings } from '@/features/quicklinks/settings';

const COPY = 'quicklinks-copy';

const link = (key: string, groupId: string | null = null) => ({
  key,
  name: key,
  url: `https://${key}.test`,
  groupId,
});

beforeEach(() => {
  resetStorage();

  updateSetting('widgets.items', (items) => [
    ...items,
    {
      id: COPY,
      type: 'quicklinks' as const,
      position: null,
      width: null,
      height: null,
      settings: quicklinksSettings,
    },
  ]);
});

describe.each([null, COPY])('groups of links in %s', (scope) => {
  const other = scope ? null : COPY;
  const groups = () => getSetting('quicklinks.groups', scope).map(({ name }) => name);
  const memberships = () => getSetting('quicklinks.links', scope).map(({ groupId }) => groupId);

  it('turns grouping on with the first one, and leaves that choice alone after', () => {
    addGroup('Work', scope);
    expect(getSetting('quicklinks.grouped', scope)).toBe(true);
    expect(getSetting('quicklinks.groups', other)).toEqual([]);

    setSetting('quicklinks.grouped', false, scope);
    addGroup('Play', scope);
    expect(getSetting('quicklinks.grouped', scope)).toBe(false);
    expect(groups()).toEqual(['Work', 'Play']);
  });

  it('keeps the links of a deleted group, and brings it back where it was', () => {
    const work = addGroup('Work', scope);
    const play = addGroup('Play', scope);

    setSetting('quicklinks.links', [link('a', work), link('b', play), link('c', work)], scope);

    const undo = removeGroup(work, scope);

    expect(groups()).toEqual(['Play']);
    expect(memberships()).toEqual([null, play, null]);

    renameGroup(play, 'Fun', scope);

    setSetting('quicklinks.links', [link('a', play), link('b', play), link('c')], scope);
    undo();
    expect(groups()).toEqual(['Work', 'Fun']);
    expect(memberships()).toEqual([play, play, work]);
  });
});

it('writes nothing elsewhere when the widget of a deleted group is gone', () => {
  const undo = removeGroup(addGroup('Work', COPY), COPY);

  updateSetting('widgets.items', (items) => items.filter(({ id }) => id !== COPY));
  undo();
  expect(getSetting('quicklinks.groups')).toEqual([]);
});

it('shows no empty groups, and links whose group is gone on their own', () => {
  const groups = [{ id: 'a' }, { id: 'b' }];
  const { loose, filled } = byGroup([link('x', 'b'), link('y', 'gone'), link('z')], groups);

  expect(loose.map(({ key }) => key)).toEqual(['y', 'z']);
  expect(filled.map(({ group }) => group.id)).toEqual(['b']);
});

it('keeps one group when two devices rename it', () => {
  const sides = {
    base: [{ id: 'a', name: 'Work' }],
    local: [{ id: 'a', name: 'Office' }],
    remote: [
      { id: 'a', name: 'Job' },
      { id: 'b', name: 'Play' },
    ],
  };

  expect(mergeLists('quicklinks.groups', sides, 'local')).toEqual([
    { id: 'a', name: 'Office' },
    { id: 'b', name: 'Play' },
  ]);
});
