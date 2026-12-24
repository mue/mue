export type Surface = {
  background: 'glass' | 'solid' | 'none';
  colour: string;
  opacity: number;
  blur: number;
  radius: number;
  border: number;
  borderColour: string;
  shadow: 'none' | 'soft' | 'strong';
  padding: number;
};

export const pageSurface: Surface = {
  background: 'glass',
  colour: '',
  opacity: 70,
  blur: 15,
  radius: 12,
  border: 1,
  borderColour: '',
  shadow: 'none',
  padding: 16,
};
