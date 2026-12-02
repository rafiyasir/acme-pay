import { toast, Toaster as Sonner } from 'sonner';

// Sonner only places and times the toasts. The look is the states mockup, section 07.
export function Toaster() {
  return <Sonner position="bottom-center" />;
}

interface Action {
  label: string;
  onClick: () => void;
}

function showToast(kind: 'success' | 'failure', message: string, action?: Action) {
  const isSuccess = kind === 'success';

  toast.custom(
    (id) => (
      <div
        role={isSuccess ? 'status' : 'alert'}
        aria-label="Notification"
        // A modal dialog switches off the pointer for the rest of the page. Retry must still work.
        style={{ pointerEvents: 'auto' }}
        className={`flex min-h-14 font-sans text-[14.5px] w-[min(420px,calc(100vw-32px))] items-center gap-3 rounded-full py-0 pr-2.5 pl-4 ${isSuccess ? 'bg-ink text-on-dark' : 'bg-danger-soft text-danger-ink'}`}
      >
        <span
          aria-hidden="true"
          className={`flex size-[26px] shrink-0 items-center justify-center rounded-full text-sm ${isSuccess ? 'bg-lime text-ink' : 'bg-danger text-surface'}`}
        >
          {isSuccess ? '✓' : '!'}
        </span>
        <span className="flex-1">{message}</span>
        {action && (
          <button
            type="button"
            onClick={() => {
              toast.dismiss(id);
              action.onClick();
            }}
            className={`min-h-10 rounded-full px-3.5 ${isSuccess ? 'bg-white/10' : 'bg-surface text-danger-ink'}`}
          >
            {action.label}
          </button>
        )}
      </div>
    ),
    { duration: isSuccess ? 5000 : 10_000 },
  );
}

export const showSuccess = (message: string, action?: Action) =>
  showToast('success', message, action);
export const showFailure = (message: string, retry: () => void) =>
  showToast('failure', message, { label: 'Retry', onClick: retry });
