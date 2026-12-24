export function zoomOf(element: Element | null) {
  if (element?.currentCSSZoom !== undefined) {
    return element.currentCSSZoom;
  }

  let zoom = 1;

  for (let node = element; node; node = node.parentElement) {
    zoom *= Number.parseFloat(getComputedStyle(node).zoom) || 1;
  }

  return zoom;
}
