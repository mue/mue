export type AppLink = { key: string; name: string; url: string; icon?: string };

export const navbarSettings = {
  zoom: 100,
  hover: false,
  maximise: true,
  refresh: true,
  refreshOption: 'page',
  apps: { enabled: false, pinned: false, links: [] as AppLink[] },
};
