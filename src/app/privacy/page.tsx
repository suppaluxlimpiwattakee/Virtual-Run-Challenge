import Link from 'next/link';
import { ConsentDocument } from '@/components/ConsentDocument';

export const metadata = {
  title: 'Participant information and consent',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 pb-20">
      <h1 className="text-2xl font-extrabold">Participant information and consent</h1>
      <p className="mt-2 text-sm text-foreground/60">
        Virtual Run Challenge, run alongside the Hypertension Symposium. Please read this before
        joining. You can return to it any time from your dashboard.
      </p>

      <ConsentDocument />

      <div className="mt-10 flex gap-3">
        <Link href="/"
          className="rounded-full bg-brand px-6 py-3 font-bold text-white shadow">
          Home
        </Link>
      </div>
    </main>
  );
}
