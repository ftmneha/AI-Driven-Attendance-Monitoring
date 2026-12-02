import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading data…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="border-rule bg-paper-raised flex flex-col items-center justify-center rounded-[24px] border px-6 py-14 text-center"
    >
      <Loader2 className="text-blue size-7 animate-spin" aria-hidden="true" />
      <p className="text-ink-soft mt-3 text-sm font-medium">{label}</p>
      <div className="mt-6 grid w-full max-w-md gap-2.5">
        <div className="bg-paper-deep h-3 w-full animate-pulse rounded-full" />
        <div className="bg-paper-deep h-3 w-4/5 animate-pulse rounded-full" />
        <div className="bg-paper-deep h-3 w-2/3 animate-pulse rounded-full" />
      </div>
    </div>
  );
}

export function EmptyState({ title = 'No records found', description = 'Nothing matches the current view.', action = null }) {
  return (
    <div className="border-rule bg-paper-raised flex flex-col items-center justify-center rounded-[24px] border px-6 py-14 text-center">
      <div className="border-rule bg-paper-deep text-ink-soft grid size-12 place-items-center rounded-full border">
        <Inbox className="size-5" aria-hidden="true" />
      </div>
      <h3 className="font-display mt-4 text-3xl font-extrabold">{title}</h3>
      <p className="text-ink-soft mt-1.5 max-w-md text-sm">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message = 'Something went wrong while fetching this view.', onRetry }) {
  return (
    <div
      role="alert"
      className="border-crimson/40 bg-paper-raised flex flex-col items-center justify-center rounded-[24px] border px-6 py-14 text-center"
    >
      <div className="bg-crimson/15 text-crimson grid size-12 place-items-center rounded-full">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </div>
      <h3 className="font-display mt-4 text-3xl font-extrabold">{title}</h3>
      <p className="text-ink-soft mt-1.5 max-w-md text-sm">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="bg-ink text-paper hover:bg-blue mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Try again
        </button>
      ) : null}
    </div>
  );
}
