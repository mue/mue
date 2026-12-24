import { menuItem, menuList, menuSurface } from '@mue/ui/menu-styles';
import { cn } from 'cn';

const surface = cn(menuSurface, menuList, 'relative isolate min-w-40');

export const menuContent = cn(surface, 'max-h-(--radix-context-menu-content-available-height)');
export const dropdownContent = cn(
  surface,
  'max-h-(--radix-dropdown-menu-content-available-height)',
);

export const menuEntry = cn(menuItem, '[&_svg]:size-4 [&_svg]:shrink-0');
export const menuSeparator = 'mx-1.5 my-1 h-px bg-border';
