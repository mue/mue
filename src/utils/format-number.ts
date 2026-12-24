export function numberLocale(language: string) {
  const numberingSystems: Record<string, string> = {
    ar: 'arab',
    fa: 'arabext',
    bn: 'beng',
    hi: 'deva',
    mr: 'deva',
    ne: 'deva',
    ta: 'tamldec',
  };

  const baseLang = language.split('-')[0] ?? '';

  if (numberingSystems[baseLang]) {
    return `${language}-u-nu-${numberingSystems[baseLang]}`;
  }

  return language;
}

export function formatNumber(value: number, locale: string | null) {
  if (!locale) {
    return String(value);
  }

  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return String(value);
  }
}

export function formatPercentage(value: number, locale: string | null) {
  if (!locale) {
    return Math.round(value * 100) + '%';
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return Math.round(value * 100) + '%';
  }
}

export function formatDigits(value: string | number, locale: string | null) {
  if (!locale) {
    return String(value);
  }

  try {
    const numValue = typeof value === 'string' ? parseInt(value, 10) : value;

    if (isNaN(numValue)) {
      return String(value);
    }

    return new Intl.NumberFormat(locale, {
      useGrouping: false,
    }).format(numValue);
  } catch {
    return String(value);
  }
}
