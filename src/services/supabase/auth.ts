import type { AuthError, Session, User } from '@supabase/supabase-js';
import { supabase, SUPABASE_NOT_CONFIGURED_MESSAGE } from './client';

export interface AuthResult<T = null> {
  data: T | null;
  error: string | null;
}

export interface SignUpPayload {
  username: string;
  email: string;
  password: string;
}

function getAppOrigin(): string {
  return window.location.origin;
}

function formatAuthError(error: AuthError | Error | unknown): string {
  if (!error) return 'An unexpected authentication error occurred.';
  if (typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    const msg = error.message;
    if (msg.toLowerCase().includes('invalid login credentials')) {
      return 'Invalid email address or password. Please check your credentials and try again.';
    }
    if (msg.toLowerCase().includes('email not confirmed')) {
      return 'Please verify your email address before signing in.';
    }
    if (msg.toLowerCase().includes('user already registered')) {
      return 'An account with this email already exists. Try signing in instead.';
    }
    return msg;
  }
  return 'Authentication failed. Please try again.';
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthResult<{ session: Session | null; user: User | null }>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { data: null, error: formatAuthError(error) };
  }

  return { data: { session: data.session, user: data.user }, error: null };
}

export async function signUpWithEmail(
  payload: SignUpPayload
): Promise<AuthResult<{ session: Session | null; user: User | null; needsVerification: boolean }>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: `${getAppOrigin()}/auth/callback`,
      data: {
        username: payload.username.trim(),
        display_name: payload.username.trim(),
      },
    },
  });

  if (error) {
    return { data: null, error: formatAuthError(error) };
  }

  return {
    data: {
      session: data.session,
      user: data.user,
      needsVerification: Boolean(data.user && !data.session),
    },
    error: null,
  };
}

export async function signInWithGoogle(): Promise<AuthResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${getAppOrigin()}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    return { data: null, error: formatAuthError(error) };
  }

  return { data: true, error: null };
}

export async function sendPasswordResetEmail(email: string): Promise<AuthResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${getAppOrigin()}/reset-password`,
  });

  if (error) {
    return { data: null, error: formatAuthError(error) };
  }

  return { data: true, error: null };
}

export async function updateUserPassword(newPassword: string): Promise<AuthResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return { data: null, error: formatAuthError(error) };
  }

  return { data: true, error: null };
}

export async function signOut(): Promise<AuthResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    return { data: null, error: formatAuthError(error) };
  }

  return { data: true, error: null };
}
