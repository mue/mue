const parse = (version: string) => {
  const [core = '', prerelease] = version.replace(/^v/, '').split('-');

  return { parts: core.split('.').map(Number), prerelease };
};

export function isNewerVersion(latest: string, current: string) {
  const next = parse(latest);
  const installed = parse(current);

  for (let i = 0; i < 3; i++) {
    const difference = (next.parts[i] ?? 0) - (installed.parts[i] ?? 0);

    if (difference) {
      return difference > 0;
    }
  }

  return !next.prerelease && Boolean(installed.prerelease);
}
