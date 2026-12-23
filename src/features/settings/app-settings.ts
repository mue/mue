export type Font = { family: string; weight: string; style: string };

export const unsetFont: Font = { family: '', weight: '', style: '' };

export const appSettings = {
  theme: 'auto' as 'auto' | 'light' | 'dark',
  language: 'en-GB',
  localeFormatting: true,
  tabName: '',
  timezone: 'auto',
  offlineMode: false,
  animations: true,
  textShadow: 'new' as 'new' | 'old' | 'none',
  widgetStyle: 'new' as 'new' | 'legacy',
  toastDuration: 2500,
  widgetOrder: ['greeting', 'time', 'quicklinks', 'quote', 'date', 'message'],
  customCss: '',
  widgetFont: { family: '', weight: '400', style: 'normal' } as Font,
  settingsFont: { family: '', weight: '400', style: 'normal' } as Font,
  imageProxy: false,
  sync: false,
};

export const experimentalSettings = {
  enabled: false,
  debug: false,
  debugTimeout: 0,
};
