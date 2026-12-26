import { readDataUrl } from '@/utils/files/read-data-url';

type IconItem = { icon?: string; iconType?: unknown; iconData?: unknown };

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
  static getChosenIcon(item: IconItem) {
    if (item.iconType === 'custom_upload' && item.iconData) {
      return item.iconData as string;
    }

    return item.iconType === 'custom_url' && item.icon ? item.icon.trim() : null;
  }

  static async uploadCustomIcon(file: File) {
    if (file.size > MAX_UPLOAD) {
      throw new Error('File must be under 2MB');
    }

    return readDataUrl(file);
  }

  static generateLetterAvatar(name: string) {
    const letter = name.charAt(0).toUpperCase();

    return {
      letter,
      backgroundColor: AVATAR_COLOURS[letter.charCodeAt(0) % AVATAR_COLOURS.length] as string,
    };
  }
}
