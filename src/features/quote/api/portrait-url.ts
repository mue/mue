export const PORTRAIT_SIZE = 44;

const WIKIMEDIA_STEPS = [120, 250, 330, 500];
const WIKIMEDIA_THUMB = /^(https:\/\/(?:thumb|upload)\.wikimedia\.org\/.+\/thumb\/.+\/)(\d+)px-/;

export function portraitUrl(url: string, size: number) {
  const needed = size * window.devicePixelRatio;
  const step = WIKIMEDIA_STEPS.find((width) => width >= needed);

  return url.replace(WIKIMEDIA_THUMB, (whole, path: string, width: string) => {
    return step && step < Number(width) ? `${path}${step}px-` : whole;
  });
}
