import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { AuthLayout } from '@/components/layout';
import { Alert, Button, Input, SupabaseNotice } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { updateUserPassword } from '@/services/supabase';
import { validatePassword } from '@/utils';

export default function ResetPasswordPage() {
  usePageTitle('Set New Password');
  const navigate = useNavigate();
  const { isConfigured, user } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ password?: string | null; confirm?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const passwordErr = validatePassword(password);
    const confirmErr = confirmPassword === password ? null : 'Passwords do not match.';
    setErrors({ password: passwordErr, confirm: confirmErr });
    if (passwordErr || confirmErr) return;

    setLoading(true);
    const { error } = await updateUserPassword(password);
    setLoading(false);

    if (error) {
      setFormError(error);
      return;
    }

    setUpdated(true);
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your myType pilot account."
      footer={<Link to="/login">Back to login</Link>}
    >
      <div className="auth-form">
        {!isConfigured && <SupabaseNotice compact />}
        {isConfigured && !user && !updated && (
          <Alert variant="warning">
            Open this page using the password reset link sent to your email address.
          </Alert>
        )}
        {formError && <Alert variant="error">{formError}</Alert>}

        {updated ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Alert variant="success">
              Your password has been updated successfully.
            </Alert>
            <Button fullWidth size="lg" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="auth-form">
            <Input
              id="reset-password"
              type="password"
              label="New password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              leftIcon={<Lock size={17} />}
              showPasswordToggle
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <Input
              id="reset-confirm-password"
              type="password"
              label="Confirm new password"
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              leftIcon={<Lock size={17} />}
              showPasswordToggle
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirm}
              required
            />
            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={loading}
              disabled={!isConfigured || !user}
            >
              Update Password
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
