import { GlobeIcon } from './Icons';

const STATUS_META = {
  checking: {
    label: 'Connecting...',
    className: 'status-badge--checking',
    title: 'Checking backend connection status',
  },
  ready: {
    label: 'MyMemory API · Free',
    className: 'status-badge--ready',
    title: 'Connected to Express backend using the free MyMemory Translation API',
  },
  missing_key: {
    label: 'API Unavailable',
    className: 'status-badge--warning',
    title: 'Translation provider is not ready yet.',
  },
  offline: {
    label: 'Backend Offline',
    className: 'status-badge--offline',
    title: 'Cannot reach the Express backend on port 5000',
  },
};

export function Header({ connectionStatus = 'checking' }) {
  const status = STATUS_META[connectionStatus] ?? STATUS_META.checking;

  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <GlobeIcon size={24} />
        </div>
        <div>
          <h1 className="brand-title">LinguaFlow</h1>
          <p className="brand-subtitle">Clean, instant language translation</p>
        </div>
      </div>

      <span className={`demo-badge ${status.className}`} title={status.title}>
        <span className="demo-dot" aria-hidden="true" />
        {status.label}
      </span>
    </header>
  );
}
