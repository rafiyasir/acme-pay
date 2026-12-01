interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry: () => void;
}

export function ErrorBanner({ title, message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-2.5 rounded-banner bg-danger-soft p-4 text-danger-ink"
    >
      {title && <p className="font-medium">{title}</p>}
      <p>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-full bg-ink px-5 text-surface"
      >
        Try again
      </button>
    </div>
  );
}
