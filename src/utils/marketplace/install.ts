import variables from 'config/variables';
import EventBus from 'utils/eventbus';
import { getHandler } from './handlerRegistry';
import { readJSON, writeJSON, type Pack } from './types';

async function trackDownload(id: string) {
  try {
    await fetch(`${variables.constants.API_URL}/marketplace/item/${id}/download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.debug('Failed to track download:', error);
  }
}

export function install(type: string, input: Pack, sideload?: boolean, _collection?: boolean) {
  const installed = readJSON<Pack[]>('installed', []);
  const duplicate = (item: Pack) =>
    (input.id !== undefined && item.id === input.id) || item.name === input.name;
  if (installed.some(duplicate)) return;

  const refreshEvent =
    getHandler(type)?.install(input, { isNewInstall: true, installed }).refreshEvent ?? null;

  if (sideload) input.sideload = true;
  writeJSON('installed', [...installed, input]);

  writeJSON('enabledPacks', {
    ...readJSON<Record<string, boolean>>('enabledPacks', {}),
    [input.id || input.name]: true,
  });

  if (input.id) trackDownload(input.id);
  if (refreshEvent) EventBus.emit('refresh', refreshEvent);
}
