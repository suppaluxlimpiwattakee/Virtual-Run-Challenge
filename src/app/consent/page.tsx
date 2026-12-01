'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConsentDocument } from '@/components/ConsentDocument';
import { SignOutButton } from '@/components/SignOutButton';

export default function ConsentPage() {
  const router = useRouter();
  const [challenge, setChallenge] = useState(false);
  const [research, setResearch] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setError(null);
    if (!challenge) {
      setError('You must agree to take part before you can continue.');
      return;
    }
    setSaving(true);
    const res = await fetch('/api/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge_consent: true, research_consent: research }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? 'Could not record your consent. Please try again.');
      return;
    }
    router.push('/register');
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-10 pb-32">
      <div className="text-center">
        <div className="text-5xl">📋</div>
        <h1 className="mt-3 text-2xl font-extrabold">Before you join</h1>
        <p className="mt-2 text-sm text-foreground/60">
          Please read this information sheet. You will be asked to agree at the bottom.
        </p>
      </div>

      <ConsentDocument />

      {/* Acceptance */}
      <div className="mt-10 rounded-2xl border-2 border-brand/30 bg-white p-5 shadow-sm">
        <h2 className="font-bold">Your decision</h2>

        <label className="mt-4 flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand"
            checked={challenge} onChange={(e) => setChallenge(e.target.checked)} />
          <span>
            <strong>Required.</strong> I have read and understood the information above. I agree to
            take part in the Virtual Run Challenge and to the collection of my health data as
            described.
          </span>
        </label>

        <label className="mt-4 flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-brand"
            checked={research} onChange={(e) => setResearch(e.target.checked)} />
          <span>
            <strong>Optional.</strong> I also agree that my de-identified data may be used for
            future research and publication. I understand I can join and win prizes either way, and
            that I can change my mind later.
          </span>
        </label>

        {error && <p className="mt-4 text-sm font-semibold text-red-600">{error}</p>}

        <button onClick={accept} disabled={saving || !challenge}
          className="mt-6 w-full rounded-full bg-brand py-4 text-lg font-bold text-white shadow-lg transition active:scale-95 disabled:opacity-40">
          {saving ? 'Recording…' : 'I agree, continue to registration →'}
        </button>

        <p className="mt-3 text-center text-xs text-foreground/50">
          Your decision and the date are recorded. If you do not wish to take part, simply close
          this page.
        </p>
        <p className="mt-4 text-center text-xs text-foreground/50">
          Signed in with the wrong account?{' '}
          <SignOutButton
            label="Sign out"
            className="font-semibold underline hover:text-foreground disabled:opacity-50"
          />
        </p>
      </div>
    </main>
  );
}
