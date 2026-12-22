type IconItem = { url?: string; icon?: string; iconType?: unknown; iconData?: unknown };

const ICON_PROVIDERS: Record<string, (domain: string) => string | null> = {
  'icon.horse': (domain) => `https://icon.horse/icon/${domain}`,
  google: (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
  duckduckgo: (domain) => `https://icons.duckduckgo.com/ip3/${domain}.ico`,
  placeholder: () => null,
};

const DEFAULT_CHAIN = ['icon.horse', 'google', 'duckduckgo', 'placeholder'];
const MAX_UPLOAD = 2 * 1024 * 1024;
const AVATAR_COLOURS = [
  '#3498db',
  '#e74c3c',
  '#2ecc71',
  '#f39c12',
  '#9b59b6',
  '#1abc9c',
  '#e67e22',
  '#34495e',
];

export class IconService {
  static getIconUrl(item: IconItem, fallbackChain = DEFAULT_CHAIN): string | string[] | null {
    if (item.iconType === 'custom_upload' && item.iconData) return item.iconData as string;
    if (item.iconType === 'custom_url' && item.icon) return item.icon.trim();
    if ((item.iconType === 'emoji' && item.icon) || item.iconType === 'letter') return null;

    const domain = this.extractDomain(item.url ?? '');
    return fallbackChain
      .map((provider) => ICON_PROVIDERS[provider]?.(domain))
      .filter((url): url is string => Boolean(url));
  }

  static extractDomain(url: string) {
    return (
      url
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0] ?? ''
    ).trim();
  }

  static uploadCustomIcon(file: File) {
    return new Promise<string>((resolve, reject) => {
      if (file.size > MAX_UPLOAD) {
        reject(new Error('File must be under 2MB'));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  static generateLetterAvatar(name: string) {
    const letter = name.charAt(0).toUpperCase();
    return {
      letter,
      backgroundColor: AVATAR_COLOURS[letter.charCodeAt(0) % AVATAR_COLOURS.length] as string,
    };
  }
}
