import { getAppState, setAppState } from '@/lib/app-state';

const KEPT = 6;

export const SUGGESTED = [
  '#ffffff',
  '#0a0a0a',
  '#ff5c25',
  '#ffb703',
  '#2a9d8f',
  '#219ebc',
  '#5a4fcf',
  '#d6336c',
];

export function rememberColour(colour: string) {
  if (SUGGESTED.includes(colour)) {
    return;
  }

  const others = getAppState().recentColours.filter((recent) => recent !== colour);

  setAppState({ recentColours: [colour, ...others].slice(0, KEPT) });
}
