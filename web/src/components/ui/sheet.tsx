import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Sheet, side "bottom" only: the dark sheet of the mobile mockups.
export const Sheet = DialogPrimitive.Root;
export const SheetTitle = DialogPrimitive.Title;

export function SheetContent({
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-ink/35" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          'fixed inset-x-2 bottom-2 z-50 flex max-h-[calc(100dvh-56px)] flex-col gap-4 overflow-y-auto rounded-[30px] bg-ink px-5 pt-3 pb-5 text-on-dark',
          className,
        )}
        {...props}
      >
        <div aria-hidden="true" className="mx-auto h-1 w-10 shrink-0 rounded-sm bg-white/25" />
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
