import { toast, Toaster as Sonner } from 'sonner';

// Sonner only places and times the toasts. The look is the chosen "cards with a detail line".
export function Toaster() {
  return <Sonner position="bottom-center" />;
}

interface Action {
  label: string;
  onClick: () => void;
}

function showToast(kind: 'success' | 'failure', title: string, detail: string, action?: Action) {
  const isSuccess = kind === 'success';

  toast.custom(
    (id) => (
      <div
        role={isSuccess ? 'status' : 'alert'}
        aria-label="Notification"
        // A modal dialog switches off the pointer for the rest of the page. Retry must still work.
        style={{ pointerEvents: 'auto' }}
        className={`flex w-[min(420px,calc(100vw-32px))] items-start gap-3 rounded-[20px] py-4 pr-3.5 pl-4 font-sans text-[15.5px] ${isSuccess ? 'bg-ink text-on-dark' : 'bg-danger-soft text-danger-ink'}`}
      >
        <span
          aria-hidden="true"
          className={`mt-px flex size-7 shrink-0 items-center justify-center rounded-full text-[15px] font-medium ${isSuccess ? 'bg-lime text-ink' : 'bg-danger text-surface'}`}
        >
          {isSuccess ? '✓' : '!'}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block text-base font-medium">{title}</strong>
          <span className="mt-0.5 block text-sm opacity-80">{detail}</span>
        </span>
        {action && (
          <button
            type="button"
            onClick={() => {
              toast.dismiss(id);
              action.onClick();
            }}
            className={`min-h-10 shrink-0 self-center rounded-full px-4 text-[15px] ${isSuccess ? 'bg-white/10' : 'bg-surface text-danger-ink'}`}
          >
            {action.label}
          </button>
        )}
      </div>
    ),
    { duration: isSuccess ? 5000 : 10_000 },
  );
}

export const showSuccess = (title: string, detail: string, action?: Action) =>
  showToast('success', title, detail, action);
export const showFailure = (title: string, detail: string, retry: () => void) =>
  showToast('failure', title, detail, { label: 'Retry', onClick: retry });
