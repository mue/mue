import { menuItem, menuList, menuSurface } from '@mue/ui/menu-styles';

import { field } from '@/components/classes';

export { menuList, menuSurface as menuContent };

export const menuOption = `${menuItem} justify-between`;

export const menuField = `${field} group/field flex max-w-full cursor-pointer items-center justify-between gap-2 pe-2.5 text-start data-[state=open]:ring-border`;

export const menuNote = 'shrink-0 ps-3 text-[12px] text-muted-foreground';
export const menuCheck = 'shrink-0 text-[16px] text-brand-ink';
export const menuChevron =
  'shrink-0 text-[16px] text-muted-foreground transition-transform duration-200 ease-out-expo group-data-[state=open]/field:rotate-180 motion-reduce:transition-none';
