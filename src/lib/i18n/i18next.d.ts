import 'i18next';
import type english from '@/i18n/locales/en-GB.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof english };
    interpolationPrefix: '{';
    interpolationSuffix: '}';
  }
}
