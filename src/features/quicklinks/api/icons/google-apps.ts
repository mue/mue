import {
  siGoogledocs,
  siGoogleforms,
  siGooglemaps,
  siGooglesheets,
  siGoogleslides,
  type SimpleIcon,
} from 'simple-icons';

const APPS: [address: string, icon: SimpleIcon][] = [
  ['docs.google.com/spreadsheets', siGooglesheets],
  ['docs.google.com/presentation', siGoogleslides],
  ['docs.google.com/forms', siGoogleforms],
  ['docs.google.com', siGoogledocs],
  ['google.com/maps', siGooglemaps],
];

export function googleAppIcon(address: string) {
  const bare = address.trim().replace(/^(https?:\/\/)?(www\.)?/i, '');

  return APPS.find(([start]) => bare.startsWith(start))?.[1];
}
