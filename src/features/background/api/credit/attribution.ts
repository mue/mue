type AttributionConfig = {
  photographer_link?: boolean;
  source_link?: boolean;
  source_name?: string;
  source_url?: string;
  utm_enabled?: boolean;
  utm_source?: string;
  utm_medium?: string;
  photo_page_link?: boolean;
};

type AttributedPhoto = { attribution_config?: unknown; source?: string };

const MUE: AttributionConfig = { source_name: 'Mue', source_url: 'https://mue.photos/' };

export function getAttributionConfig(photo: AttributedPhoto): AttributionConfig {
  if (photo.attribution_config) {
    return photo.attribution_config as AttributionConfig;
  }

  return /(^|:)mue$/.test(photo.source ?? '') ? MUE : { source_link: false };
}

export function addUTMParams(url: string, config: AttributionConfig) {
  if (!config.utm_enabled || !url) {
    return url;
  }

  const { utm_source = 'mue', utm_medium = 'referral' } = config;
  const params = new URLSearchParams({ utm_source, utm_medium });

  return `${url}${url.includes('?') ? '&' : '?'}${params}`;
}
