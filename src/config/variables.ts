import type I18n from '@eartharoid/i18n';
import * as constants from '@/config/constants';
import Stats from '@/features/stats/api/stats';

type Values = Record<string, string | number>;

const variables = {
  language: undefined as I18n | undefined,
  languagecode: '',
  getMessage: (key: string, _values?: Values): string => key,
  stats: Stats,
  constants,
};

export default variables;
