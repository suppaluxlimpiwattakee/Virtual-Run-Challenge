'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

/**
 * Starts Google sign-in straight from the landing page. Previously this linked
 * to /login, which repeated the same heading and tagline before showing the
 * same button, so new participants had to pass through a screen that added
 * nothing. /login still exists for organizer sign-in and as the redirect
 * target when someone opens a protected page while signed out.
 */
export function JoinButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setBusy(true);
    setError(null);

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setError('This site is not finished being set up. Please contact the organizers.');
      setBusy(false);
      return;
    }

    try {
      // Confirm the auth service answers before handing the browser over, so a
      // outage shows a message instead of a browser error page.
      await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`, {
        signal: AbortSignal.timeout(6000),
      });
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (err) {
      console.error('[auth] join failed:', err);
      setError(
        'Could not reach the sign-in service. Please try again in a few minutes, or contact the organizers.'
      );
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={join} disabled={busy}
        className="mt-8 flex items-center gap-3 rounded-full bg-brand px-10 py-4 text-lg font-bold text-white shadow-lg transition active:scale-95 disabled:opacity-60">
        {busy ? (
          'Opening Google…'
        ) : (
          <>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
                <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.2 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.2 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 40.4 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
              </svg>
            </span>
            Join with Google
          </>
        )}
      </button>
      {error && <p className="mt-3 max-w-xs text-sm font-medium text-red-600">{error}</p>}
    </>
  );
}
