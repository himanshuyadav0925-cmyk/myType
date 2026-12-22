import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { EmailOtpType } from '@supabase/supabase-js';
import { LoadingScreen } from '@/components/common';
import { AuthLayout } from '@/components/layout';
import { Alert, Button } from '@/components/ui';
import { usePageTitle } from '@/hooks';
import { supabase } from '@/services/supabase';

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

function formatCallbackError(rawMessage: string, errorCode?: string | null): string {
  const normalizedCode = (errorCode ?? '').toLowerCase();
  const normalizedMsg = rawMessage.toLowerCase();

  if (
    normalizedCode === 'otp_expired' ||
    normalizedMsg.includes('expired') ||
    normalizedMsg.includes('invalid or has expired')
  ) {
    return 'This verification link has expired or has already been used. Please request a new confirmation email or try signing in if your account is already verified.';
  }

  if (
    normalizedMsg.includes('code verifier') ||
    normalizedMsg.includes('non-empty')
  ) {
    return 'This verification link was opened in a different browser or tab than where you signed up. If your email is now confirmed, sign in below with your email and password.';
  }

  if (normalizedCode === 'access_denied') {
    return 'Email verification was denied or could not be completed. The link may have expired or already been used.';
  }

  return rawMessage || 'We could not verify your authentication link. Please try signing in again.';
}

export default function AuthCallbackPage() {
  usePageTitle('Completing Sign In');
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState('Authentication issue');
  const handledRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    // Prevent double-handling PKCE codes or OTP token hashes in React StrictMode
    if (handledRef.current) return;
    handledRef.current = true;

    const fail = (title: string, message: string) => {
      if (!mountedRef.current) return;
      setErrorTitle(title);
      setError(message);
    };

    const runCallback = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const rawHash = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(rawHash);

      const urlError =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error');
      const errorCode =
        searchParams.get('error_code') || hashParams.get('error_code');

      if (urlError) {
        const decoded = urlError.replace(/\+/g, ' ');
        fail(
          errorCode === 'otp_expired' ? 'Verification link expired' : 'Authentication issue',
          formatCallbackError(decoded, errorCode)
        );
        return;
      }

      if (!supabase) {
        fail(
          'Configuration required',
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file and restart the dev server.'
        );
        return;
      }

      const redirectType = searchParams.get('type') || hashParams.get('type');
      const tokenHash = searchParams.get('token_hash');
      const authCode = searchParams.get('code');
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');

      const destination = redirectType === 'recovery' ? '/reset-password' : '/dashboard';

      // 1. Handle token_hash email confirmation / recovery links (custom email templates)
      if (tokenHash && redirectType && EMAIL_OTP_TYPES.has(redirectType as EmailOtpType)) {
        const { data, error: otpErr } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: redirectType as EmailOtpType,
        });

        if (otpErr) {
          fail('Verification link invalid', formatCallbackError(otpErr.message));
          return;
        }

        if (data.session && mountedRef.current) {
          window.history.replaceState(window.history.state, '', '/auth/callback');
          navigate(destination, { replace: true });
          return;
        }
      }

      // 2. Await Supabase's internal URL detection & initialization (handles PKCE ?code= cleanly once)
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      if (!mountedRef.current) return;

      if (sessionData.session) {
        navigate(destination, { replace: true });
        return;
      }

      if (sessionErr) {
        fail('Authentication issue', formatCallbackError(sessionErr.message));
        return;
      }

      // 3. If a PKCE code is still present in the URL, surface the exact exchange error (or succeed if pending)
      if (authCode) {
        const { data: exchanged, error: exchangeErr } =
          await supabase.auth.exchangeCodeForSession(authCode);

        if (exchangeErr) {
          fail(
            exchangeErr.message.toLowerCase().includes('code verifier')
              ? 'Open in original browser or sign in'
              : 'Verification link invalid',
            formatCallbackError(exchangeErr.message)
          );
          return;
        }

        if (exchanged.session && mountedRef.current) {
          window.history.replaceState(window.history.state, '', '/auth/callback');
          navigate(destination, { replace: true });
          return;
        }
      }

      // 4. Backward compatibility for implicit #access_token links sent before PKCE was enabled
      if (accessToken && refreshToken) {
        const { data: restored, error: restoreErr } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (restoreErr) {
          fail('Verification link invalid', formatCallbackError(restoreErr.message));
          return;
        }

        if (restored.session && mountedRef.current) {
          window.history.replaceState(window.history.state, '', '/auth/callback');
          navigate(destination, { replace: true });
          return;
        }
      }

      // 5. No valid session or token detected — explain clearly instead of silently redirecting
      fail(
        'No verification session found',
        'No active session or valid verification token was found in this link. Please open the latest verification email, or sign in if your account is already confirmed.'
      );
    };

    runCallback().catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Unexpected authentication error.';
      fail('Authentication issue', formatCallbackError(msg));
    });
  }, [navigate]);

  if (error) {
    return (
      <AuthLayout
        title={errorTitle}
        subtitle="We couldn’t finish verifying your account from this link."
        footer={
          <>
            Need a new account? <Link to="/signup">Create an account</Link>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Alert variant="error">{error}</Alert>
          <Button fullWidth onClick={() => navigate('/login')}>
            Go to Sign In
          </Button>
          <Button variant="secondary" fullWidth onClick={() => navigate('/signup')}>
            Back to Sign Up
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return <LoadingScreen message="Completing secure authentication…" />;
}
