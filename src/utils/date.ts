export function nth(d: number, lang?: string) {
  if (lang && !lang.startsWith('en')) {
    return d;
  }

  if (d > 3 && d < 21) {
    return `${d}th`;
  }

  switch (d % 10) {
    case 1:
      return `${d}st`;
    case 2:
      return `${d}nd`;
    case 3:
      return `${d}rd`;
    default:
      return `${d}th`;
  }
}

export function convertTimezone(date: Date | string, tz: string) {
  return new Date(new Date(date).toLocaleString('en-US', { timeZone: tz }));
}
