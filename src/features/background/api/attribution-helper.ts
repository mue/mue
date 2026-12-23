export type AttributionConfig = {
  enabled?: boolean;
  photographer_link?: boolean;
  photographer_url_template?: string | null;
  source_link?: boolean;
  source_name?: string;
  source_url?: string | null;
  utm_enabled?: boolean;
  utm_source?: string;
  utm_medium?: string;
  photo_page_link?: boolean;
  format?: string;
  custom_text?: string | null;
};

type AttributedPhoto = {
  attribution_config?: unknown;
  source?: unknown;
  hidden?: boolean;
  photographerURL?: unknown;
  photoURL?: unknown;
};

const capitalize = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
const providerOf = (photo: AttributedPhoto) => {
  return (
    String(photo.source || '')
      .split(':')
      .pop() ?? ''
  );
};

const linked = (source_name: string, source_url: string): AttributionConfig => {
  return {
    enabled: true,
    photographer_link: true,
    source_link: true,
    source_name,
    source_url,
    utm_enabled: false,
    photo_page_link: true,
  };
};

const PROVIDER_DEFAULTS: Record<string, AttributionConfig> = {
  unsplash: {
    ...linked('Unsplash', 'https://unsplash.com/'),
    utm_enabled: true,
    utm_source: 'mue',
    utm_medium: 'referral',
  },
  pexels: linked('Pexels', 'https://www.pexels.com/'),
  pixabay: linked('Pixabay', 'https://pixabay.com/'),
  flickr: linked('Flickr', 'https://www.flickr.com/'),
  mue: linked('Mue', 'https://mue.photos/'),
  static: {
    enabled: true,
    photographer_link: false,
    source_link: false,
    utm_enabled: false,
    photo_page_link: false,
  },
};

function applyDefaults(config: AttributionConfig, provider: string): AttributionConfig {
  return {
    enabled: config.enabled !== false,
    photographer_link: config.photographer_link !== false,
    photographer_url_template: config.photographer_url_template || null,
    source_link: config.source_link !== false,
    source_name: config.source_name || capitalize(provider),
    source_url: config.source_url || null,
    utm_enabled: config.utm_enabled === true,
    utm_source: config.utm_source || 'mue',
    utm_medium: config.utm_medium || 'referral',
    photo_page_link: config.photo_page_link !== false,
    format: config.format || 'default',
    custom_text: config.custom_text || null,
  };
}

export function getAttributionConfig(photo: AttributedPhoto): AttributionConfig {
  const provider = providerOf(photo);

  if (photo.attribution_config) {
    return applyDefaults(photo.attribution_config as AttributionConfig, provider);
  }

  return (
    PROVIDER_DEFAULTS[provider] ?? {
      enabled: photo.hidden !== true,
      photographer_link: !!photo.photographerURL,
      source_link: false,
      utm_enabled: false,
      photo_page_link: !!photo.photoURL,
      source_name: capitalize(provider),
    }
  );
}

export function addUTMParams(url: string, config: AttributionConfig) {
  if (!config.utm_enabled || !url) {
    return url;
  }

  const params = [
    config.utm_source && `utm_source=${encodeURIComponent(config.utm_source)}`,
    config.utm_medium && `utm_medium=${encodeURIComponent(config.utm_medium)}`,
  ].filter(Boolean);

  return params.length > 0 ? `${url}${url.includes('?') ? '&' : '?'}${params.join('&')}` : url;
}
