/**
 * Clears seeded demo data and test artifacts so the site is presentable.
 *
 *   npm run reset-demo                    # dry run, shows exactly what would go
 *   npm run reset-demo -- --yes           # actually delete
 *   npm run reset-demo -- --yes --codes 10   # also mint 10 fresh access codes
 *
 * Only touches accounts whose email ends in @demo.local, which is what the
 * seed script creates. Real Google accounts are never deleted by this script.
 * Deleting a profile cascades to that person's logs, points, tickets and badges.
 */
import { config } from 'dotenv';
config({ path: '.env.local', quiet: true });
import { createClient } from '@supabase/supabase-js';
import { randomInt } from 'node:crypto';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}
const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const args = process.argv.slice(2);
const execute = args.includes('--yes');
const codesIdx = args.indexOf('--codes');
const newCodes = codesIdx >= 0 ? Number(args[codesIdx + 1]) || 0 : 0;

const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function generateCode(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += CHARSET[randomInt(CHARSET.length)];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

async function main() {
  const { data: userList } = await admin.auth.admin.listUsers();
  const demoUsers = (userList?.users ?? []).filter((u) => u.email?.endsWith('@demo.local'));
  const demoIds = demoUsers.map((u) => u.id);

  const { data: profiles } = await admin.from('profiles').select('user_id, nickname, is_admin');
  const demoProfiles = (profiles ?? []).filter((p) => demoIds.includes(p.user_id));
  const keptProfiles = (profiles ?? []).filter((p) => !demoIds.includes(p.user_id));

  const { count: draws } = await admin
    .from('raffle_draws')
    .select('*', { count: 'exact', head: true });
  const { data: codes } = await admin.from('access_codes').select('code, used_by');
  const unusedCodes = (codes ?? []).filter((c) => !c.used_by);

  console.log(execute ? 'RESETTING\n' : 'DRY RUN, nothing will change\n');
  console.log('Demo accounts to delete:');
  for (const p of demoProfiles) console.log('  - ' + p.nickname);
  if (!demoProfiles.length) console.log('  (none)');
  console.log(`\nRaffle draw records to clear: ${draws ?? 0}`);
  console.log(`Unused access codes to clear: ${unusedCodes.length}`);
  if (newCodes) console.log(`Fresh access codes to create: ${newCodes}`);
  console.log('\nAccounts that will be KEPT:');
  for (const p of keptProfiles) console.log('  - ' + p.nickname + (p.is_admin ? ' [admin]' : ''));

  if (!execute) {
    console.log('\nRe-run with --yes to apply.');
    return;
  }

  // Draw history first, since it references profiles.
  if (draws) {
    await admin.from('raffle_draws').delete().not('id', 'is', null);
    console.log(`\ncleared ${draws} raffle draw records`);
  }

  for (const c of unusedCodes) await admin.from('access_codes').delete().eq('code', c.code);
  if (unusedCodes.length) console.log(`cleared ${unusedCodes.length} unused access codes`);

  for (const p of demoProfiles) {
    await admin.from('profiles').delete().eq('user_id', p.user_id); // cascades to logs
    await admin.auth.admin.deleteUser(p.user_id);
    console.log(`deleted ${p.nickname} and all of their data`);
  }

  if (newCodes) {
    const rows = Array.from({ length: newCodes }, () => ({
      code: generateCode(),
      note: 'Attending team trial',
    }));
    const { data } = await admin.from('access_codes').insert(rows).select('code');
    console.log('\nNew access codes:');
    for (const r of data ?? []) console.log('  ' + r.code);
  }

  console.log('\nDone.');
}

main().catch((e) => {
  console.error('Failed:', e.message ?? e);
  process.exit(1);
});
