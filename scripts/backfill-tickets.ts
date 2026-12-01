/**
 * Recompute weekly-goal raffle tickets for every participant, across every
 * week they have logs for.
 *
 *   npm run backfill-tickets -- --dry      # show what would be awarded
 *   npm run backfill-tickets               # actually award
 *
 * Needed because tickets used to be granted per log. The weekly-goal system
 * replaced that and the migration cleared the old rows, so anyone who logged
 * before the upgrade is owed tickets. Safe to run repeatedly: a unique index
 * on (user_id, iso_week, goal_key) makes re-inserts no-ops.
 */
import { config } from 'dotenv';
config({ path: '.env.local', quiet: true });
import { createClient } from '@supabase/supabase-js';
import { isoWeekKey } from '../src/lib/dates';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}
const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const dry = process.argv.includes('--dry');

async function main() {
  const [{ data: profiles }, { data: bp }, { data: ex }, { data: wt }] = await Promise.all([
    admin.from('profiles').select('user_id, nickname'),
    admin.from('bp_logs').select('user_id, local_date'),
    admin.from('exercise_logs').select('user_id, local_date, equivalent_km'),
    admin.from('weight_logs').select('user_id, iso_week'),
  ]);
  if (!profiles?.length) {
    console.log('No participants.');
    return;
  }

  // user -> week -> evidence
  type Week = { bpDays: Set<string>; exDays: Set<string>; km: number; weighed: boolean };
  const byUser = new Map<string, Map<string, Week>>();
  const week = (u: string, w: string): Week => {
    if (!byUser.has(u)) byUser.set(u, new Map());
    const weeks = byUser.get(u)!;
    if (!weeks.has(w)) weeks.set(w, { bpDays: new Set(), exDays: new Set(), km: 0, weighed: false });
    return weeks.get(w)!;
  };

  for (const r of bp ?? []) week(r.user_id, isoWeekKey(r.local_date)).bpDays.add(r.local_date);
  for (const r of ex ?? []) {
    const w = week(r.user_id, isoWeekKey(r.local_date));
    w.exDays.add(r.local_date);
    w.km += Number(r.equivalent_km);
  }
  for (const r of wt ?? []) week(r.user_id, r.iso_week).weighed = true;

  const names = new Map(profiles.map((p) => [p.user_id, p.nickname]));
  const rows: { user_id: string; source: string; iso_week: string; goal_key: string }[] = [];
  const perPerson = new Map<string, number>();

  for (const [userId, weeks] of byUser) {
    for (const [isoWeek, w] of weeks) {
      const met: string[] = [];
      if (w.bpDays.size >= 4) met.push('bp_week');
      if (w.exDays.size >= 3 || w.km >= 10) met.push('exercise_week');
      if (w.weighed) met.push('weigh_week');
      if (met.length === 3) met.push('perfect_week');
      for (const goal of met) {
        rows.push({ user_id: userId, source: goal, iso_week: isoWeek, goal_key: goal });
        perPerson.set(userId, (perPerson.get(userId) ?? 0) + 1);
      }
    }
  }

  if (!rows.length) {
    console.log('Nobody has met a weekly goal yet, so there are no tickets to award.');
    return;
  }

  console.log(`${dry ? 'Would award' : 'Awarding'} ${rows.length} tickets:`);
  for (const [userId, n] of [...perPerson].sort((a, b) => b[1] - a[1]))
    console.log(`  ${String(n).padStart(3)}  ${names.get(userId) ?? userId}`);

  if (dry) {
    console.log('\nDry run, nothing written. Re-run without --dry to apply.');
    return;
  }

  // Insert one at a time so existing tickets (unique-index conflicts) are skipped
  let added = 0;
  for (const row of rows) {
    const { error } = await admin.from('raffle_tickets').insert(row);
    if (!error) added++;
  }
  console.log(`\nDone. ${added} new tickets added, ${rows.length - added} already existed.`);
}

main().catch((e) => {
  console.error('Failed:', e.message ?? e);
  process.exit(1);
});
