/**
 * Grant (or revoke) admin access by nickname.
 *
 *   npm run make-admin -- House
 *   npm run make-admin -- House --revoke
 *   npm run make-admin -- --list
 *
 * The person must sign in and finish registration FIRST, so their profile
 * exists. Admin status is deliberately not settable from inside the app.
 */
import { config } from 'dotenv';
config({ path: '.env.local', quiet: true });
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const args = process.argv.slice(2);
const revoke = args.includes('--revoke');
const list = args.includes('--list');
const nickname = args.find((a) => !a.startsWith('--'));

async function main() {
  if (list || !nickname) {
    const { data, error } = await admin
      .from('profiles')
      .select('nickname, full_name, is_admin')
      .order('nickname');
    if (error) throw error;
    if (!data?.length) {
      console.log('No participants registered yet.');
      return;
    }
    console.log('Registered participants:');
    for (const p of data)
      console.log(`  ${p.is_admin ? '[ADMIN]' : '       '} ${p.nickname}  (${p.full_name})`);
    if (!nickname) console.log('\nUsage: npm run make-admin -- <nickname> [--revoke]');
    return;
  }

  // Case-insensitive lookup so capitalization never trips you up
  const { data: match, error: findErr } = await admin
    .from('profiles')
    .select('user_id, nickname, is_admin')
    .ilike('nickname', nickname)
    .maybeSingle();
  if (findErr) throw findErr;
  if (!match) {
    console.error(`No participant with nickname "${nickname}".`);
    console.error('They must sign in and complete registration first.');
    console.error('Run with --list to see everyone registered.');
    process.exit(1);
  }

  const next = !revoke;
  if (match.is_admin === next) {
    console.log(`${match.nickname} is already ${next ? 'an admin' : 'a regular participant'}.`);
    return;
  }

  const { error } = await admin
    .from('profiles')
    .update({ is_admin: next })
    .eq('user_id', match.user_id);
  if (error) throw error;

  console.log(`${match.nickname} is now ${next ? 'an ADMIN' : 'a regular participant'}.`);
}

main().catch((err) => {
  console.error('Failed:', err.message ?? err);
  process.exit(1);
});
