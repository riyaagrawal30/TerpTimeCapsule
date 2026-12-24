// Login with a code sent by email. Owner: Theeksha.
// Screens use these through '@/lib/api'. The real check that an address is allowed happens on the
// server (supabase/migrations/..._umd_login.sql); the check here only gives a quicker message.

import { useEffect, useState } from 'react';

import { getSupabase, isSupabaseConfigured } from './supabase';

export type SessionState =
  | { status: 'loading' }
  /** This phone has no .env.local, so login is off and the app runs on practice data. */
  | { status: 'notSetUp' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; userId: string; email: string };

/** Quick check for the sign-in screen. The server makes the real decision. */
export function isUmdEmail(email: string): boolean {
  return /^[^@\s]+@(umd\.edu|terpmail\.umd\.edu)$/.test(email.trim().toLowerCase());
}

type AuthErrorLike = { message?: string; status?: number; code?: string; name?: string };

/**
 * Turns a Supabase error into a message that is safe and clear to show people.
 * `during` says which action failed, so a "send code" error never talks about a wrong code.
 */
function friendlyError(error: AuthErrorLike, during: 'send' | 'verify' | 'signOut'): Error {
  const message = error.message ?? '';
  if (__DEV__) {
    // Only while developing: shows the real error in the terminal running Expo.
    console.warn(`[login:${during}]`, error.status, error.code, message);
  }
  if (error.name === 'AuthRetryableFetchError' || /network request failed|failed to fetch/i.test(message)) {
    return new Error("Can't reach the server. Check your connection and try again.");
  }
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || /rate limit|security purposes/i.test(message)) {
    return new Error('Too many tries. Wait a minute, then ask for a new code.');
  }
  if (during === 'send') {
    // Our server rule refused the address (Auth hook message, or the database's own check).
    if (/umd\.edu|email addresses can join|database error saving new user/i.test(message) || error.status === 403) {
      return new Error('Only @umd.edu and @terpmail.umd.edu email addresses can join.');
    }
    if (error.code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(message)) {
      return new Error('That email address doesn’t look right. Check it and try again.');
    }
    return new Error('We couldn’t send a code. Please try again.');
  }
  if (during === 'verify') {
    if (error.code === 'otp_expired' || /expired|invalid|token/i.test(message)) {
      return new Error('That code is wrong or has expired. Check it, or ask for a new one.');
    }
  }
  return new Error('Something went wrong. Please try again.');
}

/** Emails a 6-digit login code. Creates the account the first time, if the address is allowed. */
export async function sendLoginCode(email: string): Promise<void> {
  const cleaned = email.trim().toLowerCase();
  if (!isUmdEmail(cleaned)) {
    // Approved test accounts skip this quick check; the server still decides.
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleaned)) throw new Error('Enter your full email address.');
  }
  const { error } = await getSupabase().auth.signInWithOtp({
    email: cleaned,
    options: { shouldCreateUser: true },
  });
  if (error) throw friendlyError(error, 'send');
}

/** Checks the code from the email. On success the person is signed in. */
export async function verifyLoginCode(email: string, code: string): Promise<void> {
  const token = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(token)) throw new Error('Enter the 6-digit code from the email.');
  const { error } = await getSupabase().auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token,
    type: 'email',
  });
  if (error) throw friendlyError(error, 'verify');
}

/** Signs out on this phone. */
export async function signOut(): Promise<void> {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw friendlyError(error, 'signOut');
}

/**
 * Whether someone is signed in, kept up to date as they sign in and out.
 * Use it to decide whether to show the app or the sign-in screen.
 */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>(() =>
    isSupabaseConfigured() ? { status: 'loading' } : { status: 'notSetUp' },
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState(
        session
          ? { status: 'signedIn', userId: session.user.id, email: session.user.email ?? '' }
          : { status: 'signedOut' },
      );
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return state;
}
