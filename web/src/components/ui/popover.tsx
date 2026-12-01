import * as PopoverPrimitive from '@radix-ui/react-popover';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Popover, restyled to the white menu of the filter mockup.
export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export function PopoverContent({
  className,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align="start"
        sideOffset={8}
        collisionPadding={12}
        className={cn(
          'z-50 flex max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-24px)] flex-col gap-1 overflow-y-auto rounded-menu bg-surface p-2.5 shadow-menu',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
