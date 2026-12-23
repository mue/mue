import { getRawSetting } from '@/lib/settings';
export function getLocaleCode() {
  const language = getRawSetting('language')?.replace(/_/g, '-') || 'en-GB';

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
  const localeFormatting = getRawSetting('localeFormatting');
  if (localeFormatting === 'false' || localeFormatting === null) {
    return String(value);
  }
  try {
    return new Intl.NumberFormat(getLocaleCode(), options).format(value);
  } catch {
    return String(value);
  }
}

export function formatPercentage(value: number) {
  const localeFormatting = getRawSetting('localeFormatting');
  if (localeFormatting === 'false') {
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
  const localeFormatting = getRawSetting('localeFormatting');
  if (localeFormatting === 'false') {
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
