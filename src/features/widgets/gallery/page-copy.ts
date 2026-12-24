const LEFT_OUT = 'iframe, video, canvas, script';
const FIELDS = 'input, textarea';

type Field = HTMLInputElement | HTMLTextAreaElement;

export function copyOfPage(page = document.getElementById('widgets')) {
  if (!page) {
    return null;
  }

  const copy = page.cloneNode(true) as HTMLElement;
  const written = [...page.querySelectorAll<Field>(FIELDS)];

  copy.querySelectorAll<Field>(FIELDS).forEach((field, index) => {
    field.removeAttribute('name');
    field.value = written[index]?.value ?? '';
  });

  copy.querySelectorAll(LEFT_OUT).forEach((element) => element.remove());
  copy.querySelectorAll('[id]:not(svg *)').forEach((element) => element.removeAttribute('id'));

  copy.removeAttribute('id');
  copy.className = 'widgets-copy';

  const frame = document.createElement('div');

  frame.className = `${page.parentElement?.className ?? ''} page-copy animate-none! **:animate-none! **:transition-none!`;
  frame.append(copy);
  return frame;
}
