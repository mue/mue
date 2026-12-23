import { useHashLocation } from 'wouter/use-hash-location';

const ROOT = '/edit';

export const editorPath = (id?: string | null) => (id ? `${ROOT}/${id}` : ROOT);

export const isEditorPath = (pathname: string) => {
  return pathname === ROOT || pathname.startsWith(`${ROOT}/`);
};

export function useEditorRoute() {
  const [pathname] = useHashLocation();
  const open = isEditorPath(pathname);

  return { open, selected: open ? pathname.slice(ROOT.length + 1) || null : null };
}
