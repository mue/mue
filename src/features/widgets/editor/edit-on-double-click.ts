import type { MouseEvent } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { editorPath } from '@/features/widgets/editor/route';

const HAS_OWN_CLICK =
  'a, button, input, textarea, select, label, [role="button"]:not([aria-haspopup="menu"]), [contenteditable]';

export function editOnDoubleClick(event: MouseEvent<HTMLElement>, id?: string) {
  const { target, currentTarget } = event;

  if (!(target instanceof Element) || !currentTarget.contains(target)) {
    return;
  }

  event.stopPropagation();

  if (!target.closest(HAS_OWN_CLICK)) {
    getSelection()?.removeAllRanges();
    navigate(editorPath(id));
  }
}
