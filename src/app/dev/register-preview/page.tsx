import { notFound } from 'next/navigation';
import RegisterForm from '@/app/register/RegisterForm';

// Local-only preview of the registration form, so it can be reviewed without
// a Google sign-in and a fresh account. Returns 404 outside `npm run dev`.
// Submitting fails harmlessly with "Not signed in": nothing is saved.
export const dynamic = 'force-dynamic';

export default function RegisterPreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <>
      <p className="bg-gold/30 px-4 py-2 text-center text-xs font-semibold">
        Preview only (local). Submitting will not save anything.
      </p>
      <RegisterForm consentedAt={new Date().toISOString()} research={true} />
    </>
  );
}
