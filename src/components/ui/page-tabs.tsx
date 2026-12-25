import { useGlide } from '@mue/ui/motion';
import { TabCount, TabLine, tabStateStyles, tabStyles, type Tab } from '@mue/ui/tabs';
import { cn } from 'cn';
import { Tabs as Primitive } from 'radix-ui';
import { use, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { pageTabs } from '@/components/classes';
import { TabsSlot } from '@/components/settings/header';

type Props<T extends string> = {
  label: string;
  value: T;
  tabs: Tab<T>[];
  onChange: (value: T) => void;
  children: ReactNode;
};

export function PageTabs<T extends string>({ label, value, tabs, onChange, children }: Props<T>) {
  const slot = use(TabsSlot);
  const glide = useGlide();

  const list = (
    <Primitive.List
      aria-label={label}
      className={cn(
        'flex overflow-x-auto border-0 border-b border-solid border-border [scrollbar-width:none]',
        pageTabs,
      )}
    >
      {tabs.map((tab) => (
        <Primitive.Trigger
          key={tab.value}
          value={tab.value}
          className={cn(tabStyles, tabStateStyles(tab.value === value))}
        >
          {tab.label}
          {tab.count !== undefined && <TabCount>{tab.count}</TabCount>}
          {tab.value === value && <TabLine glide={glide} />}
        </Primitive.Trigger>
      ))}
    </Primitive.List>
  );

  return (
    <Primitive.Root value={value} onValueChange={(next) => onChange(next as T)}>
      {slot && createPortal(list, slot)}
      {children}
    </Primitive.Root>
  );
}
