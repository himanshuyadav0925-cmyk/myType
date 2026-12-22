import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '@/components/layout';
import { Alert, Button, GoogleIcon, Input, SupabaseNotice } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { signInWithGoogle, signUpWithEmail } from '@/services/supabase';
import {
  getPasswordStrength,
  validateEmail,
  validatePassword,
  validateUsername,
} from '@/utils';

export default function SignupPage() {
  usePageTitle('Create Account');
  const navigate = useNavigate();
  const { isConfigured } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors = {
      username: validateUsername(username),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword:
        confirmPassword !== password ? 'Passwords do not match.' : confirmPassword ? null : 'Confirm your password.',
      terms: acceptedTerms ? null : 'Please acknowledge the Terms of Service and Privacy Policy.',
    };

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    const { data, error } = await signUpWithEmail({ username, email, password });
    setLoading(false);

    if (error) {
      setFormError(error);
      return;
    }

    if (data?.needsVerification) {
      setVerificationSent(true);
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  const handleGoogleSignup = async () => {
    setFormError(null);
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleLoading(false);
      setFormError(error);
    }
  };

  if (verificationSent) {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle="Your pilot registration is almost complete."
        footer={<Link to="/login">Back to sign in</Link>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', textAlign: 'center' }}>
          <span
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--color-success-soft)',
              color: '#86EFAC',
            }}
          >
            <CheckCircle2 size={28} />
          </span>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', lineHeight: 1.65 }}>
            We sent a confirmation link to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>.
            Open the link to activate your account and launch into your dashboard.
          </p>
          <Button variant="secondary" fullWidth onClick={() => navigate('/login')}>
            Return to Login
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join myType and claim your pilot callsign."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <div className="auth-form">
        {!isConfigured && <SupabaseNotice compact />}
        {formError && <Alert variant="error">{formError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Input
            id="signup-username"
            label="Username"
            placeholder="StarPilot_01"
            autoComplete="username"
            leftIcon={<User size={17} />}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
            hint="3–24 characters: letters, numbers, underscores."
            required
          />

          <Input
            id="signup-email"
            type="email"
            label="Email address"
            placeholder="pilot@mytype.gg"
            autoComplete="email"
            leftIcon={<Mail size={17} />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />

          <div>
            <Input
              id="signup-password"
              type="password"
              label="Password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              leftIcon={<Lock size={17} />}
              showPasswordToggle
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            {password && (
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', gap: 5 }}>
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      style={{
                        flex: 1,
                        height: 4,
                        borderRadius: 99,
                        background:
                          strength.score >= step ? strength.color : 'rgba(148, 163, 184, 0.16)',
                        transition: 'background 0.2s ease',
                      }}
                    />
                  ))}
                </div>
                <span className="mono" style={{ fontSize: '0.72rem', color: strength.color }}>
                  Strength: {strength.label}
                </span>
              </div>
            )}
          </div>

          <Input
            id="signup-confirm-password"
            type="password"
            label="Confirm password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            leftIcon={<Lock size={17} />}
            showPasswordToggle
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            required
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                fontSize: '0.83rem',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                style={{ marginTop: 3, accentColor: 'var(--accent-purple)' }}
              />
              <span>
                I acknowledge the{' '}
                <Link to="/terms" style={{ color: 'var(--accent-blue)' }}>
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/privacy" style={{ color: 'var(--accent-blue)' }}>
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errors.terms && (
              <span className="field-error" role="alert">
                {errors.terms}
              </span>
            )}
          </div>

          <Button type="submit" fullWidth size="lg" loading={loading} disabled={!isConfigured}>
            Create Account
          </Button>
        </form>

        <div className="divider">or sign up with</div>

        <Button
          variant="secondary"
          fullWidth
          size="lg"
          leftIcon={<GoogleIcon />}
          loading={googleLoading}
          disabled={!isConfigured || loading}
          onClick={handleGoogleSignup}
        >
          Sign up with Google
        </Button>
      </div>
    </AuthLayout>
  );
}
