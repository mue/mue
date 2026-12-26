export const TEXTURES = ['none', 'dots', 'grid', 'lines', 'grain', 'vignette'] as const;

export type Texture = (typeof TEXTURES)[number];

type Layer = { image: string; size?: string; position?: string };

const svgImage = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const square = (side: number) => `${side}px ${side}px`;

function dots(scale: number): Layer {
  const radius = 1.5 * Math.sqrt(scale);

  return {
    image: `radial-gradient(#fff ${radius}px, transparent ${radius + 0.5}px)`,
    size: square(Math.round(18 * scale)),
  };
}

function grid(scale: number): Layer {
  const gap = Math.round(32 * scale);

  return {
    image:
      'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
    size: square(gap),
    position: square(Math.round(gap / 2)),
  };
}

function lines(scale: number): Layer {
  const gap = Math.round(16 * scale);
  const over = gap / 4;
  const end = gap + over;

  const corners = `M${-over} ${over} ${over} ${-over}M${gap - over} ${end} ${end} ${gap - over}`;
  const diagonal = `M${-over} ${end} ${end} ${-over}`;

  return {
    image: svgImage(
      `<svg xmlns='http://www.w3.org/2000/svg' width='${gap}' height='${gap}'><path d='${corners}${diagonal}' stroke='#fff'/></svg>`,
    ),
    size: square(gap),
  };
}

function grain(scale: number): Layer {
  const side = Math.round(200 * scale);

  return {
    image: svgImage(
      `<svg xmlns='http://www.w3.org/2000/svg' width='${side}' height='${side}'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${0.8 / scale}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='${side}' height='${side}' filter='url(#n)'/></svg>`,
    ),
    size: square(side),
  };
}

const PATTERNS = { dots, grid, lines, grain };

const VIGNETTE: Layer = {
  image: 'radial-gradient(ellipse at center, transparent 45%, #000 120%)',
};

export const isPattern = (texture: string): texture is keyof typeof PATTERNS => {
  return Object.hasOwn(PATTERNS, texture);
};

function layerOf(texture: string, scale: number) {
  if (isPattern(texture)) {
    return PATTERNS[texture](scale);
  }

  return texture === 'vignette' ? VIGNETTE : null;
}

export function textureStyle(texture: string, amount: number, size = 100) {
  const layer = layerOf(texture, size / 100);

  return layer
    ? {
        backgroundImage: layer.image,
        backgroundSize: layer.size,
        backgroundPosition: layer.position ?? 'round(50%, 1px) round(50%, 1px)',
        opacity: amount / 100,
      }
    : null;
}
