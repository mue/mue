import { beforeEach, expect, it } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import {
  addNote,
  listNotes,
  noteTitle,
  openNote,
  removeNote,
  togglePinned,
} from '@/features/notes/api/notes';
import type { Note } from '@/features/notes/settings';

const open = (): Note => ({
  id: getSetting('notes.id'),
  text: getSetting('notes.text'),
  pinned: getSetting('notes.pinned'),
});

const others = () => getSetting('notes.others');
const texts = () => listNotes(open(), others()).map(({ text }) => text);

const second = { id: 'b', text: 'Second', pinned: false };

beforeEach(() => {
  resetStorage();
  setSetting('notes.text', 'First');
  setSetting('notes.others', [second]);
});

it('keeps the note that was open when another is opened or added', () => {
  openNote(second, null);
  expect(open()).toEqual(second);
  expect(others()).toEqual([{ id: '', text: 'First', pinned: false }]);

  addNote(null);
  expect(open().text).toBe('');
  expect(texts()).toEqual(['', 'Second', 'First']);
});

it('does not pile up empty notes', () => {
  addNote(null);
  const { id } = open();

  addNote(null);
  expect(open().id).toBe(id);

  openNote(second, null);
  expect(texts()).toEqual(['Second', 'First']);
});

it('lists pinned notes first', () => {
  expect(texts()).toEqual(['Second', 'First']);

  togglePinned(open(), null);
  expect(texts()).toEqual(['First', 'Second']);

  togglePinned(second, null);
  expect(texts()).toEqual(['Second', 'First']);
});

it('puts a deleted note back without losing what was written since', () => {
  const undoOpen = removeNote(open(), null);

  expect(texts()).toEqual(['Second']);
  setSetting('notes.text', 'Second, edited');

  undoOpen();
  expect(open().text).toBe('First');
  expect(texts()).toEqual(['Second, edited', 'First']);

  const undoOther = removeNote(others()[0]!, null);

  expect(texts()).toEqual(['First']);
  undoOther();
  expect(texts()).toEqual(['Second, edited', 'First']);
});

it('leaves an empty note after the last one is deleted', () => {
  setSetting('notes.others', []);
  removeNote(open(), null);

  expect(texts()).toEqual(['']);
});

it('names a note after its first line with text', () => {
  expect(noteTitle('\n\n## Shopping\nMilk')).toBe('Shopping');
  expect(noteTitle('- Milk')).toBe('Milk');
  expect(noteTitle(' \n')).toBe('');
});
