'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/**
 * Signs the participant out. Clears the Supabase session (which clears the
 * auth cookies the server reads) and sends them to the login page.
 */
export function SignOutButton({
  className = '',
  label = 'Sign out',
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      // Clears the organizer cookie if one is set; harmless otherwise.
      await fetch('/api/admin/logout', { method: 'POST' });
      await createClient().auth.signOut();
    } catch (err) {
      // Even if the network call fails, clear local state and leave the app.
      console.error('[auth] sign-out failed:', err);
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <button onClick={signOut} disabled={busy} className={className}>
      {busy ? 'Signing out…' : label}
    </button>
  );
}
