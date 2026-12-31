import { AlertIcon, CloseIcon } from './Icons';

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-content">
        <AlertIcon size={18} />
        <span>{message}</span>
      </div>
      <button
        type="button"
        className="icon-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss error message"
      >
        <CloseIcon size={16} />
      </button>
    </div>
  );
}
