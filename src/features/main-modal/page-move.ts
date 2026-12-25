import type { DeepLink } from '@/app/router';
import { SIDEBAR_GROUPS, TAB_TYPES } from '@/features/main-modal/tab-config';

export type Move = 'down' | 'up' | 'in' | 'out' | 'next' | 'previous';

const TABS_OF_A_PAGE = ['widgets', 'widgets/add'];

const order = SIDEBAR_GROUPS.flat().map(({ name }) => name);

export const pageName = (link: DeepLink) => {
  return link && link.tab !== TAB_TYPES.SETTINGS ? link.tab : (link?.section ?? 'widgets');
};

export function placeOf(link: DeepLink) {
  const name = pageName(link);

  return name === TAB_TYPES.DISCOVER || !link?.subSection ? name : `${name}/${link.subSection}`;
}

const depthOf = (place: string) => {
  return TABS_OF_A_PAGE.includes(place) ? 1 : place.split('/').length;
};

export function moveBetween(from: string, to: string): Move | null {
  if (from === to) {
    return null;
  }

  if (TABS_OF_A_PAGE.includes(from) && TABS_OF_A_PAGE.includes(to)) {
    return TABS_OF_A_PAGE.indexOf(to) > TABS_OF_A_PAGE.indexOf(from) ? 'next' : 'previous';
  }

  const [before, after] = [from, to].map((place) => order.indexOf(place.split('/')[0]!));

  if (before !== after) {
    return after! > before! ? 'down' : 'up';
  }

  return depthOf(to) < depthOf(from) ? 'out' : 'in';
}
