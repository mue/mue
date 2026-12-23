import { menuItem, menuList, menuSurface } from '@mue/ui/menu-styles';
import { cn } from 'cn';

export const menuContent = cn(
  menuSurface,
  menuList,
  'max-h-(--radix-context-menu-content-available-height) min-w-40',
);

export const menuEntry = cn(menuItem, '[&_svg]:size-4 [&_svg]:shrink-0');
export const menuSeparator = 'mx-1.5 my-1 h-px bg-border';
