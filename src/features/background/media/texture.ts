export const TEXTURES = ['none', 'dots', 'grid', 'lines', 'grain', 'vignette'] as const;

export type Texture = (typeof TEXTURES)[number];

const NOISE = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='200' height='200' filter='url(#n)'/></svg>",
);

const DIAGONALS = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><path d='M-4 4 4-4M-4 20 20-4M12 20 20 12' stroke='#fff'/></svg>",
);

const LAYERS: Record<
  Exclude<Texture, 'none'>,
  { image: string; size?: string; position?: string }
> = {
  dots: { image: 'radial-gradient(#fff 1.5px, transparent 2px)', size: '18px 18px' },
  grid: {
    image:
      'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
    size: '32px 32px',
    position: '16px 16px',
  },
  lines: { image: `url("data:image/svg+xml,${DIAGONALS}")`, size: '16px 16px' },
  grain: { image: `url("data:image/svg+xml,${NOISE}")`, size: '200px 200px' },
  vignette: { image: 'radial-gradient(ellipse at center, transparent 45%, #000 120%)' },
};

export function textureStyle(texture: string, amount: number) {
  const layer = Object.hasOwn(LAYERS, texture) ? LAYERS[texture as keyof typeof LAYERS] : null;

  return layer
    ? {
        backgroundImage: layer.image,
        backgroundSize: layer.size,
        backgroundPosition: layer.position ?? 'round(50%, 1px) round(50%, 1px)',
        opacity: amount / 100,
      }
    : null;
}
