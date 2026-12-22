import { Alert } from './Alert';

interface SupabaseNoticeProps {
  compact?: boolean;
}

export function SupabaseNotice({ compact = false }: SupabaseNoticeProps) {
  return (
    <Alert variant="warning">
      <strong>Supabase setup required.</strong>{' '}
      {compact ? (
        <span>
          Add <code className="mono">VITE_SUPABASE_URL</code> and{' '}
          <code className="mono">VITE_SUPABASE_ANON_KEY</code> to <code className="mono">.env</code>{' '}
          to activate real authentication and saved data.
        </span>
      ) : (
        <span>
          No backend credentials were detected in this environment. Copy{' '}
          <code className="mono">.env.example</code> to <code className="mono">.env</code> and add
          your <code className="mono">VITE_SUPABASE_URL</code> and{' '}
          <code className="mono">VITE_SUPABASE_ANON_KEY</code>. Authentication is intentionally
          disabled until connected — no fake sign-ins are simulated.
        </span>
      )}
    </Alert>
  );
}
