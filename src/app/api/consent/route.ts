import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { CONSENT_VERSION } from '@/components/ConsentDocument';

/**
 * Records a consent decision. Written with the service role so the timestamp
 * and document version come from the server, not the browser.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || body.challenge_consent !== true)
    return NextResponse.json(
      { error: 'You must agree to take part before continuing.' },
      { status: 400 }
    );

  const admin = createAdminClient();
  const { error } = await admin.from('consents').insert({
    user_id: user.id,
    consent_version: CONSENT_VERSION,
    challenge_consent: true,
    research_consent: body.research_consent === true,
    user_agent: req.headers.get('user-agent')?.slice(0, 500) ?? null,
  });
  if (error) {
    console.error('[consent] insert failed:', error);
    return NextResponse.json({ error: 'Could not record your consent.' }, { status: 500 });
  }

  // Keep the profile mirror in step if they have already registered
  await admin
    .from('profiles')
    .update({
      research_consent: body.research_consent === true,
      consent_version: CONSENT_VERSION,
      consent_at: new Date().toISOString(),
    })
    .eq('user_id', user.id);

  return NextResponse.json({ ok: true });
}
