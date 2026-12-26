export type SettingsField = {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  secure?: boolean;
  default?: unknown;
  placeholder?: string;
  help_text?: string;
  options?: { value: string; label: string; sends?: string }[];
  dynamic?: boolean;
  options_source?: string;
  min?: number;
  max?: number;
  step?: number;
};

export type PhotoMap = {
  list: string;
  take?: number;
  params?: Record<string, string>;
  headers?: Record<string, string>;
  pages?: number;
  url: string;
  photographer: string;
  photographer_page?: string;
  description?: string;
  photo_page?: string;
  colour?: string;
};

export type MarketplaceItem = {
  id?: string;
  name: string;
  display_name?: string;
  author?: string;
  language?: string;
  type: string;
  version?: string;
  description?: string;
  icon_url?: string;
  keywords?: string[];
  search_text?: string;
  colour?: string;
  sideload?: boolean;
  api_enabled?: boolean;
  requires_api_key?: boolean;
  api_endpoint?: string;
  api_provider?: string;
  photo_map?: PhotoMap;
  direct_api?: boolean;
  cache_refresh_interval?: number;
  attribution?: unknown;
  settings?: Record<string, string>;
  setup?: unknown;
  recipe?: unknown;
  items?: unknown;
  icon?: string;
  updated_at?: string;
  settings_schema?: SettingsField[];
  in_collections?: { name: string; display_name?: string }[];
  item_count?: number;
  photos?: unknown[];
  quotes?: unknown[];
  noAuthorImg?: boolean;
};

export type PackCategory = 'photo_packs' | 'quote_packs' | 'preset_settings' | 'widgets';

export const typeKeys: Record<string, PackCategory> = {
  widget: 'widgets',
  widgets: 'widgets',
  photos: 'photo_packs',
  quotes: 'quote_packs',
  settings: 'preset_settings',
  photo_packs: 'photo_packs',
  quote_packs: 'quote_packs',
  preset_settings: 'preset_settings',
};
