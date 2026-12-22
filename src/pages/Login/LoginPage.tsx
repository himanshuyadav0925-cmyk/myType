import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/layout';
import { Alert, Button, GoogleIcon, Input, SupabaseNotice } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { signInWithEmail, signInWithGoogle } from '@/services/supabase';
import { validateEmail } from '@/utils';

export default function LoginPage() {
  usePageTitle('Sign In');
  const navigate = useNavigate();
  const location = useLocation();
  const { isConfigured } = useAuth();

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const emailErr = validateEmail(email);
    const passwordErr = password ? null : 'Password is required.';
    setFieldErrors({ email: emailErr, password: passwordErr });
    if (emailErr || passwordErr) return;

    setLoading(true);
    const { error } = await signInWithEmail(email, password);
    setLoading(false);

    if (error) {
      setFormError(error);
      return;
    }

    navigate(from, { replace: true });
  };

  const handleGoogleLogin = async () => {
    setFormError(null);
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleLoading(false);
      setFormError(error);
    }
  };

  return (
    <AuthLayout
      title="Welcome back, Pilot"
      subtitle="Sign in to access your command dashboard and stats."
      footer={
        <>
          Don’t have an account? <Link to="/signup">Create an account</Link>
        </>
      }
    >
      <div className="auth-form">
        {!isConfigured && <SupabaseNotice compact />}
        {formError && <Alert variant="error">{formError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Input
            id="login-email"
            type="email"
            label="Email address"
            placeholder="pilot@mytype.gg"
            autoComplete="email"
            leftIcon={<Mail size={17} />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            required
          />

          <Input
            id="login-password"
            type="password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            leftIcon={<Lock size={17} />}
            showPasswordToggle
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            required
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -4 }}>
            <Link
              to="/forgot-password"
              style={{ fontSize: '0.84rem', color: 'var(--accent-blue)' }}
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" fullWidth size="lg" loading={loading} disabled={!isConfigured}>
            Sign In
          </Button>
        </form>

        <div className="divider">or continue with</div>

        <Button
          variant="secondary"
          fullWidth
          size="lg"
          leftIcon={<GoogleIcon />}
          loading={googleLoading}
          disabled={!isConfigured || loading}
          onClick={handleGoogleLogin}
        >
          Continue with Google
        </Button>
      </div>
    </AuthLayout>
  );
}
