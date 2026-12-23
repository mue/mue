let canvas: CanvasRenderingContext2D | null = null;

function firstText(element: Element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    if (walker.currentNode.textContent?.trim()) {
      return walker.currentNode as Text;
    }
  }

  return null;
}

export function textTop(element: Element) {
  const text = firstText(element);

  if (!text?.parentElement) {
    return null;
  }

  canvas ??= document.createElement('canvas').getContext('2d');

  if (!canvas) {
    return null;
  }

  const range = document.createRange();

  range.selectNodeContents(text);
  canvas.font = getComputedStyle(text.parentElement).font;

  const [line] = range.getClientRects();
  const letters = canvas.measureText(text.data);
  const height = letters.fontBoundingBoxAscent + letters.fontBoundingBoxDescent;

  if (!line || !height) {
    return null;
  }

  const scale = line.height / height;

  return line.top + (letters.fontBoundingBoxAscent - letters.actualBoundingBoxAscent) * scale;
}
