export const API_URL = 'https://api.muetab.com/v2';
export const LATEST_RELEASE_URL = 'https://api.github.com/repos/mue/mue/releases/latest';
export const OPENSTREETMAP_URL = 'https://www.openstreetmap.org';

export const MARKETPLACE_URL = 'https://muetab.com/marketplace';
export const MARKETPLACE_DATA_URL = 'https://marketplace-data.muetab.com';
export const VERSIONS_URL = `${MARKETPLACE_DATA_URL}/versions.json`;
export const EMBED_CHECK_URL = 'https://muetab.com/embed-check';
export const NEWS_FEED_URL = 'https://muetab.com/news-feed';
export const CHANGELOG_URL = 'https://muetab.com/blog/changelog';

export const LINKS = {
  bugReport:
    'https://github.com/mue/mue/issues/new?assignees=&labels=bug&projects=&template=issue_report.yml',
  contact: 'https://muetab.com/contact',
  contributors: 'https://github.com/mue/mue/graphs/contributors',
  discord: 'https://discord.gg/zv8C9F8',
  donate: 'https://github.com/sponsors/mue',
  email: 'mailto:hello@muetab.com',
  latestRelease: 'https://github.com/mue/mue/releases/latest',
  muePhotos: 'https://mue.photos',
  privacy: 'https://muetab.com/privacy',
  unsplash: 'https://unsplash.com/?utm_source=mue&utm_medium=referral',
  x: 'https://x.com/getmue',
} as const;

export const SENTRY_DSN =
  'https://430352fd4b174d688ebd82fc85c22c58@o1217438.ingest.sentry.io/6359480';

export { version as VERSION } from '../../package.json';
