import { cn } from 'cn';
import { Switch as Primitive } from 'radix-ui';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof Primitive.Root>, 'onChange' | 'onCheckedChange'> & {
  onChange: (checked: boolean) => void;
};

export function Switch({ onChange, className, ...props }: Props) {
  return (
    <Primitive.Root
      onCheckedChange={onChange}
      className={cn(
        'group/switch relative h-6 w-10 shrink-0 cursor-pointer rounded-full border-0 bg-input p-0 ring-offset-2 ring-offset-card transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand',
        className,
      )}
      {...props}
    >
      <Primitive.Thumb
        data-glide
        className="absolute start-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/35%)] transition-[inset-inline-start,width] duration-200 ease-out-expo group-active/switch:w-[22px] group-disabled/switch:w-[18px] data-[state=checked]:start-[19px] data-[state=checked]:bg-knob data-[state=checked]:group-active/switch:start-[15px] data-[state=checked]:group-disabled/switch:start-[19px] motion-reduce:transition-none"
      />
    </Primitive.Root>
  );
}
