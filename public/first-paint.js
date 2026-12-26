(() => {
  const style = document.createElement('style');

  const read = () => {
    try {
      return JSON.parse(localStorage.getItem('paint:next'));
    } catch {
      return null;
    }
  };

  const load = async (url) => {
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const image = new Image();

    image.src = URL.createObjectURL(await response.blob());

    try {
      await image.decode();
    } catch (error) {
      URL.revokeObjectURL(image.src);
      throw error;
    }

    return image.src;
  };

  const hint = read();
  const look = (hint && (Date.now() < hint.until ? hint.now : hint.then)) || {};

  const background = look.image
    ? `url(${JSON.stringify(look.image)}) center / cover no-repeat`
    : look.paint || '#000';

  style.textContent = `
    html { background: #000; }
    body { background: transparent !important; }

    html::before {
      content: '';
      position: fixed;
      inset: 0;
      z-index: -3;
      background: ${background};
      filter: ${(hint && hint.filter) || 'none'};
    }
  `;

  document.head.append(style);

  for (const { family, href } of (hint && hint.fonts) || []) {
    const link = document.createElement('link');

    link.rel = 'stylesheet';
    link.dataset.font = family;
    link.href = href;
    document.head.append(link);
  }

  window.firstPaint = { look, style };

  if (look.url) {
    window.firstPaint.photo = load(look.url);
    window.firstPaint.photo.catch(() => {});
  }
})();
