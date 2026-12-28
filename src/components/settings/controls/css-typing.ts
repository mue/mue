const INDENT = '  ';

export type Edit = { from: number; to: number; text: string; select: [number, number] };

const lineStartOf = (value: string, at: number) => value.slice(0, at).lastIndexOf('\n') + 1;

const replace = (from: number, to: number, text: string, caret = text.length): Edit => {
  return { from, to, text, select: [from + caret, from + caret] };
};

function changeLines(
  value: string,
  start: number,
  end: number,
  change: (lines: string) => string,
): Edit | null {
  const from = lineStartOf(value, start);
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const found = value.indexOf('\n', last);
  const to = found === -1 ? value.length : found;

  const lines = value.slice(from, to);
  const text = change(lines);

  if (text === lines) {
    return null;
  }

  const firstLineLength = (block: string) => block.split('\n', 1).join('').length;
  const firstShift = firstLineLength(text) - firstLineLength(lines);
  const startStays = start === from && end > start;
  const nextStart = startStays ? start : Math.max(from, start + firstShift);

  const lastLine = from + text.lastIndexOf('\n') + 1;
  const nextEnd = start === end ? nextStart : Math.max(lastLine, end + text.length - lines.length);

  return { from, to, text, select: [nextStart, nextEnd] };
}

function tab(value: string, start: number, end: number, shift: boolean) {
  if (shift) {
    return changeLines(value, start, end, (lines) => lines.replace(/^(\t| {1,2})/gm, ''));
  }

  if (value.slice(start, end).includes('\n')) {
    return changeLines(value, start, end, (lines) => lines.replace(/^(?=.)/gm, INDENT));
  }

  return replace(start, end, INDENT);
}

function enter(value: string, start: number, end: number) {
  const line = value.slice(lineStartOf(value, start), start);
  const indent = /^[ \t]*/.exec(line)![0];
  const opens = /\{\s*$/.test(line);
  const inside = `\n${indent}${opens ? INDENT : ''}`;

  if (opens && /^[ \t]*\}/.test(value.slice(end))) {
    return replace(start, end, `${inside}\n${indent}`, inside.length);
  }

  return inside === '\n' ? null : replace(start, end, inside);
}

function closeBrace(value: string, start: number, end: number) {
  const line = value.slice(lineStartOf(value, start), start);

  if (!/^[ \t]+$/.test(line)) {
    return null;
  }

  return replace(start - /(\t| {1,2})$/.exec(line)![0].length, end, '}');
}

export function typingEdit(
  key: string,
  value: string,
  start: number,
  end: number,
  shift = false,
): Edit | null {
  if (key === 'Tab') {
    return tab(value, start, end, shift);
  }

  if (key === 'Enter') {
    return enter(value, start, end);
  }

  if (key === '}') {
    return closeBrace(value, start, end);
  }

  return null;
}
