export type AppLink = { key: string; name: string; url: string; icon?: string };
export type Todo = { value: string; done: boolean };

export const navbarSettings = {
  zoom: 100,
  hover: false,
  maximise: true,
  refresh: true,
  refreshOption: 'page',
  notes: { enabled: true, pinned: false, text: '' },
  todo: { enabled: false, pinned: false, items: [] as Todo[] },
  apps: { enabled: false, pinned: false, links: [] as AppLink[] },
};
