import { errorMessage } from "@/application/errors";

export function Loading() {
  return (
    <p className="state muted" role="status">
      Loading...
    </p>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="state muted">{message}</p>;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="state error" role="alert">
      <p>{errorMessage(error)}</p>
      <button type="button" className="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
