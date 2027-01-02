import { settingsStore } from '@/lib/settings';
import { readDataUrl } from '@/utils/files/read-data-url';
import { saveFile } from '@/utils/files/save-file';

import {
  type CustomBackground,
  getAllBackgrounds,
} from '@/features/background/api/own-photos/custom-background-db';
import { libraryStore } from '@/features/marketplace/library';
import { exportEvents } from '@/features/stats/api/history';
import { postEvent } from '@/features/stats/api/stats';
import { statsStore } from '@/features/stats/api/store';

const LARGEST_IMAGES = 200 * 1024 * 1024;

const pad = (value: number) => value.toString().padStart(2, '0');

export async function uploadedImages() {
  const files = (await getAllBackgrounds()).flatMap(({ file }) => file ?? []);
  const size = files.reduce((total, file) => total + file.size, 0);

  return { count: files.length, size, tooBig: size > LARGEST_IMAGES };
}

export type Uploaded = Awaited<ReturnType<typeof uploadedImages>>;

async function writeBackground({ file, url, ...details }: CustomBackground) {
  const { name, folder, uploadDate, dimensions, blurHash } = details;
  const address = file ? await readDataUrl(file) : url;

  return new Blob([
    JSON.stringify({ url: address, name, folder, uploadDate, dimensions, blurHash }),
  ]);
}

export async function createBackup(images: boolean) {
  const stored = (await getAllBackgrounds()).filter(({ file }) => images || !file);
  const parts: (Blob | string)[] = [];

  const history = await exportEvents().catch(() => ({ events: [], details: {} }));

  const settings = JSON.stringify(
    {
      version: 8,
      settings: settingsStore.getState(),
      library: libraryStore.getState(),
      stats: statsStore.getState(),
      events: history.events,
      eventDetails: history.details,
    },
    undefined,
    4,
  );

  for (const background of stored) {
    parts.push(parts.length ? ',\n' : '', await writeBackground(background));
  }

  const content = parts.length
    ? [settings.replace(/\n}$/, ',\n    "backgrounds": [\n'), ...parts, '\n    ]\n}']
    : [settings];

  return new Blob(content, { type: 'text/json' });
}

export async function exportSettings({ images = false } = {}) {
  const date = new Date();
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

  saveFile(await createBackup(images), `mue_settings_backup_${day}_${time}.json`);
  postEvent('tab', 'Settings exported');
}
