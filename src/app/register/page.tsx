import { redirect } from 'next/navigation';
import { getUserAndProfile, getLatestConsent } from '@/lib/auth';
import RegisterForm from './RegisterForm';

// Consent must be recorded before registration can be reached.
export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect('/login');
  if (profile) redirect('/dashboard');

  const consent = await getLatestConsent(user.id);
  if (!consent?.challenge_consent) redirect('/consent');

  return <RegisterForm consentedAt={consent.consented_at} research={consent.research_consent} />;
}
