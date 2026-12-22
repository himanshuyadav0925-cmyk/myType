import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send } from 'lucide-react';
import { AuthLayout } from '@/components/layout';
import { Alert, Button, Input, SupabaseNotice } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { sendPasswordResetEmail } from '@/services/supabase';
import { validateEmail } from '@/utils';

export default function ForgotPasswordPage() {
  usePageTitle('Forgot Password');
  const { isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setLoading(true);
    const { error } = await sendPasswordResetEmail(email);
    setLoading(false);

    if (error) {
      setFormError(error);
      return;
    }

    setSent(true);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your registered email to receive a secure recovery link."
      footer={<Link to="/login">Back to login</Link>}
    >
      <div className="auth-form">
        {!isConfigured && <SupabaseNotice compact />}
        {formError && <Alert variant="error">{formError}</Alert>}

        {sent ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Alert variant="success">
              If an account exists for <strong>{email}</strong>, a password reset link has been sent.
              Check your inbox and follow the instructions to set a new password.
            </Alert>
            <Link to="/login" className="btn btn-secondary btn-lg btn-full">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="auth-form">
            <Input
              id="forgot-email"
              type="email"
              label="Email address"
              placeholder="pilot@mytype.gg"
              autoComplete="email"
              leftIcon={<Mail size={17} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={emailError}
              required
            />
            <Button
              type="submit"
              fullWidth
              size="lg"
              leftIcon={<Send size={16} />}
              loading={loading}
              disabled={!isConfigured}
            >
              Send Reset Email
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
