import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Sheet, side "bottom" only: the dark sheet of the mobile mockups.
export const Sheet = DialogPrimitive.Root;
export const SheetTitle = DialogPrimitive.Title;

const SHEET_LOOK =
  'flex flex-col gap-4 overflow-y-auto rounded-[30px] bg-ink px-5 pt-3 pb-5 text-on-dark';

interface SheetContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  // A round bite in the top-right corner with an X in it that closes the sheet.
  notchClose?: boolean;
}

export function SheetContent({ className, children, notchClose, ...props }: SheetContentProps) {
  const handle = (
    <div aria-hidden="true" className="mx-auto h-1 w-10 shrink-0 rounded-sm bg-white/25" />
  );

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-ink/35" />
      {notchClose ? (
        // The wrapper has no colour. The body is masked, and the X is its sibling, because a
        // mask would hide a button inside it.
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn('fixed inset-x-2 bottom-2 z-50', className)}
          {...props}
        >
          <div className={cn('sheet-notch max-h-[calc(100dvh-56px)]', SHEET_LOOK)}>
            {handle}
            {children}
          </div>
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute top-0.5 right-0.5 flex size-12 items-center justify-center rounded-full bg-lime text-ink"
          >
            <X aria-hidden="true" size={20} />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      ) : (
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            'fixed inset-x-2 bottom-2 z-50 max-h-[calc(100dvh-56px)]',
            SHEET_LOOK,
            className,
          )}
          {...props}
        >
          {handle}
          {children}
        </DialogPrimitive.Content>
      )}
    </DialogPrimitive.Portal>
  );
}
