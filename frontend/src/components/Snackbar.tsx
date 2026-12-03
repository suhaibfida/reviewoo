interface SnackbarProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
  onDismiss: () => void;
}

export function Snackbar({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: SnackbarProps) {
  return (
    <div className="snackbar" role="status" aria-live="polite">
      <span className="snackbar-message">{message}</span>
      <button type="button" className="snackbar-action" onClick={onAction}>
        {actionLabel}
      </button>
      <button
        type="button"
        className="snackbar-close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        &times;
      </button>
    </div>
  );
}
