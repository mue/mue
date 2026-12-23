import { getSetting } from '@/lib/settings';
export function getLocaleCode() {
  const language = getSetting('app.language');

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

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}) {
  if (!getSetting('app.localeFormatting')) {
    return String(value);
  }
  try {
    return new Intl.NumberFormat(getLocaleCode(), options).format(value);
  } catch {
    return String(value);
  }
}

export function formatPercentage(value: number) {
  if (!getSetting('app.localeFormatting')) {
    return Math.round(value * 100) + '%';
  }
  try {
    return new Intl.NumberFormat(getLocaleCode(), {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return Math.round(value * 100) + '%';
  }
}

export function formatDigits(value: string | number) {
  if (!getSetting('app.localeFormatting')) {
    return String(value);
  }
  try {
    const numValue = typeof value === 'string' ? parseInt(value, 10) : value;
    if (isNaN(numValue)) {
      return String(value);
    }
    return new Intl.NumberFormat(getLocaleCode(), {
      useGrouping: false,
    }).format(numValue);
  } catch {
    return String(value);
  }
}
