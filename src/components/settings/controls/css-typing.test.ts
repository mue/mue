import { describe, expect, it } from 'vitest';

import { typingEdit } from './css-typing';

function press(key: string, marked: string, shift = false) {
  const [before = '', ...rest] = marked.split('|');
  const [selected = '', after = ''] = rest.length > 1 ? rest : ['', ...rest];

  const value = before + selected + after;
  const start = before.length;
  const edit = typingEdit(key, value, start, start + selected.length, shift);

  if (!edit) {
    return null;
  }

  const next = value.slice(0, edit.from) + edit.text + value.slice(edit.to);
  const [from, to] = edit.select;

  if (from === to) {
    return `${next.slice(0, from)}|${next.slice(from)}`;
  }

  return `${next.slice(0, from)}|${next.slice(from, to)}|${next.slice(to)}`;
}

describe('Tab', () => {
  it('indents at the caret', () => {
    expect(press('Tab', 'a {\n|\n}')).toBe('a {\n  |\n}');
  });

  it('replaces a selection within one line', () => {
    expect(press('Tab', 'a|bc|d')).toBe('a  |d');
  });

  it('indents every selected line but not empty ones', () => {
    expect(press('Tab', 'a {\n|b: 1;\n\nc: 2;|\n}')).toBe('a {\n|  b: 1;\n\n  c: 2;|\n}');
  });

  it('leaves the line a selection only reaches the start of', () => {
    expect(press('Tab', '|a\nb\n|c')).toBe('|  a\n  b\n|c');
  });

  it('takes one level off with Shift', () => {
    expect(press('Tab', '    co|lor', true)).toBe('  co|lor');
    expect(press('Tab', '  a\n\tb|\n    c|', true)).toBe('  a\nb|\n  c|');
    expect(press('Tab', '\n| |x', true)).toBe('\n|x');
  });

  it('changes nothing when there is nothing to take off', () => {
    expect(press('Tab', 'a|', true)).toBeNull();
  });
});

describe('Enter', () => {
  it('keeps the indent of the line', () => {
    expect(press('Enter', '  a: 1;|')).toBe('  a: 1;\n  |');
  });

  it('indents after an opening brace', () => {
    expect(press('Enter', 'a {|')).toBe('a {\n  |');
  });

  it('puts the closing brace on a line of its own', () => {
    expect(press('Enter', '  a {|}')).toBe('  a {\n    |\n  }');
  });

  it('is left to the browser without an indent', () => {
    expect(press('Enter', 'a: 1;|')).toBeNull();
  });
});

describe('closing brace', () => {
  it('takes one level off an empty line', () => {
    expect(press('}', 'a {\n  |')).toBe('a {\n}|');
  });

  it('is left to the browser after text', () => {
    expect(press('}', 'a { |')).toBeNull();
  });
});
