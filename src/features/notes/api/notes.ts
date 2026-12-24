import { getSetting, setSetting } from '@/lib/settings';

import type { Note } from '@/features/notes/settings';

type Scope = string | null;

const hasText = ({ text }: Note) => text.trim() !== '';

const newId = () => Date.now().toString(36);

const readNotes = (scope: Scope) => ({
  open: {
    id: getSetting('notes.id', scope),
    text: getSetting('notes.text', scope),
    pinned: getSetting('notes.pinned', scope),
  },
  others: getSetting('notes.others', scope),
});

function writeNotes(open: Note, others: Note[], scope: Scope) {
  setSetting('notes.others', others, scope);
  setSetting('notes.id', open.id, scope);
  setSetting('notes.text', open.text, scope);
  setSetting('notes.pinned', open.pinned, scope);
}

export function listNotes(open: Note, others: Note[]) {
  return [open, ...others].toSorted((a, b) => {
    return Number(b.pinned) - Number(a.pinned) || (a.id < b.id ? 1 : -1);
  });
}

export function noteTitle(text: string) {
  const line = text.split('\n').find((candidate) => candidate.trim()) ?? '';

  return line.replace(/^\s*(#{1,6}|[-*+>])\s+/, '').trim();
}

export function openNote(note: Note, scope: Scope) {
  const { open, others } = readNotes(scope);

  if (note.id === open.id) {
    return;
  }

  const rest = others.filter(({ id }) => id !== note.id);

  writeNotes(note, hasText(open) ? [...rest, open] : rest, scope);
}

export function addNote(scope: Scope) {
  if (hasText(readNotes(scope).open)) {
    openNote({ id: newId(), text: '', pinned: false }, scope);
  }
}

export function togglePinned({ id }: Note, scope: Scope) {
  const { open, others } = readNotes(scope);

  if (id === open.id) {
    setSetting('notes.pinned', !open.pinned, scope);
    return;
  }

  const next = others.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note));

  setSetting('notes.others', next, scope);
}

export function removeNote(note: Note, scope: Scope) {
  const { open, others } = readNotes(scope);
  const wasOpen = note.id === open.id;

  if (wasOpen) {
    const [next = { id: newId(), text: '', pinned: false }, ...rest] = others;

    writeNotes(next, rest, scope);
  } else {
    setSetting(
      'notes.others',
      others.filter(({ id }) => id !== note.id),
      scope,
    );
  }

  return () => {
    if (wasOpen) {
      openNote(note, scope);
    } else {
      setSetting('notes.others', [...readNotes(scope).others, note], scope);
    }
  };
}

export function clearNote(scope: Scope) {
  const { open: cleared } = readNotes(scope);

  const combine = ({ text }: Note) => {
    return hasText({ ...cleared, text }) ? `${cleared.text}\n\n${text}` : cleared.text;
  };

  setSetting('notes.text', '', scope);

  return () => {
    const { open, others } = readNotes(scope);

    if (open.id === cleared.id) {
      setSetting('notes.text', combine(open), scope);
      return;
    }

    const existing = others.find(({ id }) => id === cleared.id);
    const restored = existing ? { ...existing, text: combine(existing) } : cleared;

    setSetting('notes.others', [...others.filter((note) => note !== existing), restored], scope);
  };
}
