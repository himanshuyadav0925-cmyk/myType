import { BrandLogo } from './BrandLogo';

interface LoadingScreenProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingScreen({
  message = 'Initializing flight deck…',
  fullScreen = true,
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: fullScreen ? '100vh' : '320px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: 32,
        background: fullScreen ? 'var(--bg-primary)' : 'transparent',
      }}
    >
      <div style={{ animation: 'floatY 3.2s ease-in-out infinite' }}>
        <BrandLogo variant="concept01" size="md" showWordmark />
      </div>
      <div style={{ width: 200 }}>
        <div className="progress-track" style={{ height: 4 }}>
          <div
            className="progress-fill"
            style={{ width: '68%', animation: 'pulseSoft 1.8s ease-in-out infinite' }}
          />
        </div>
      </div>
      <p
        style={{
          fontSize: '0.84rem',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.06em',
        }}
      >
        {message}
      </p>
    </div>
  );
}
