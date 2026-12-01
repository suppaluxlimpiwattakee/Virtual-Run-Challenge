import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasAdminSession } from '@/lib/admin-session';

/**
 * Server-side admin gate for /api/admin/* routes: verifies the session AND the
 * is_admin flag in the database (never trusts the client).
 */
export async function requireAdmin() {
  // Shared organizer login (username + password), if configured and present.
  if (await hasAdminSession()) return { user: null, admin: createAdminClient() };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, admin: null };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('is_admin')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!profile?.is_admin) return { user: null, admin: null };
  return { user, admin };
}

/**
 * Page-level admin gate. Accepts either a Google account flagged is_admin or a
 * valid shared organizer session. Redirects otherwise. Use this in admin pages
 * instead of checking profile.is_admin directly, so both sign-in paths work.
 */
export async function assertAdminPage() {
  if (await hasAdminSession()) return { organizer: true as const, profile: null };
  const { getUserAndProfile } = await import('@/lib/auth');
  const { user, profile } = await getUserAndProfile();
  const { redirect } = await import('next/navigation');
  if (!user) redirect('/login');
  if (!profile?.is_admin) redirect('/dashboard');
  return { organizer: false as const, profile };
}
