import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useRef } from 'react';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  // The confirm button is red for what cannot be undone.
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// A question that needs a yes or a no. The focus starts on the safe answer.
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive,
  busy,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelButton = useRef<HTMLButtonElement>(null);

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onCancel()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-ink/35" />
        <DialogPrimitive.Content
          role="alertdialog"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            cancelButton.current?.focus();
          }}
          className="fixed top-1/2 left-1/2 z-[70] flex w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-2.5 rounded-[22px] bg-surface p-6 shadow-menu"
        >
          <DialogPrimitive.Title className="text-[22px] font-medium">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="text-[15.5px] leading-[1.55] text-ink-soft">
            {description}
          </DialogPrimitive.Description>
          <div className="mt-3.5 flex flex-wrap justify-end gap-2">
            <button
              ref={cancelButton}
              type="button"
              onClick={onCancel}
              className="min-h-12 rounded-full border border-pager-line px-[22px] text-[15.5px]"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className={cn(
                'min-h-12 rounded-full px-[22px] text-[15.5px] font-medium disabled:opacity-75',
                destructive ? 'bg-danger text-surface' : 'bg-ink text-surface',
              )}
            >
              {confirmLabel}
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
