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

export function chosenIcon({ icon, iconType, iconData }: IconItem) {
  if (iconType === 'custom_upload' && iconData) {
    return iconData as string;
  }

  return iconType === 'custom_url' && icon ? icon.trim() : null;
}

export const readIcon = async (file: File) => (file.size > MAX_UPLOAD ? null : readDataUrl(file));

export function letterAvatar(name: string) {
  const letter = name.charAt(0).toUpperCase();

  return {
    letter,
    backgroundColor: AVATAR_COLOURS[letter.charCodeAt(0) % AVATAR_COLOURS.length] as string,
  };
}
