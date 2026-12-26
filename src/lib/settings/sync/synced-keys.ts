import { settingsStore } from '@/lib/settings';
import { documents, settingKeys, type Document } from '@/lib/settings/sync/documents';
import type { Items } from '@/lib/settings/sync/remote';

export const PREFIX = 'sync:';

const LOCAL_ONLY = 'app.sync';

const inDocuments = documents.flatMap(({ settings }) => settings);

export const plainKeys = settingKeys.filter((key) => {
  return key !== LOCAL_ONLY && !inDocuments.includes(key);
});

export const isOn = () => settingsStore.getState().app.sync;

export const earlierKeys = ({ settings }: Document, items: Items) => {
  return settings.map((key) => PREFIX + key).filter((key) => key in items);
};
