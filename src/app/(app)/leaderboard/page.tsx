import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserAndProfile, getSettings } from '@/lib/auth';
import { RouteProgress } from '@/components/RouteProgress';
import type { LeaderboardRow } from '@/lib/types';

function Board({
  title,
  subtitle,
  rows,
  me,
  value,
  unit,
  tickets,
  showTickets = true,
}: {
  title: string;
  subtitle: string;
  rows: LeaderboardRow[];
  me: string;
  value: (r: LeaderboardRow) => number | string;
  unit: string;
  tickets: Map<string, number>;
  /** Hidden on the tickets board itself, where it would repeat the main value. */
  showTickets?: boolean;
}) {
  const medals = ['🥇', '🥈', '🥉'];
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-bold">{title}</h2>
      <p className="text-xs text-foreground/50">{subtitle}</p>
      <ol className="mt-3 space-y-1">
        {rows.slice(0, 20).map((r, i) => (
          <li key={r.nickname}
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
              r.nickname === me ? 'bg-brand/10 font-extrabold' : i % 2 ? 'bg-black/[0.02]' : ''
            }`}>
            <span className="flex items-center gap-2">
              <span className="w-7 text-center">{medals[i] ?? `${i + 1}.`}</span>
              {r.nickname}
              {r.nickname === me && <span className="text-[10px] text-brand">you</span>}
            </span>
            <span className="flex items-baseline gap-2.5">
              {showTickets && (
                <span
                  title={`${tickets.get(r.nickname) ?? 0} raffle tickets`}
                  className="text-xs font-semibold text-foreground/45"
                >
                  🎟️ {tickets.get(r.nickname) ?? 0}
                </span>
              )}
              <span className="font-bold">
                {value(r)}{' '}
                <span className="text-xs font-normal text-foreground/50">
                  {/* "1 tickets" reads badly: drop a trailing s when the value is exactly 1 */}
                  {value(r) === 1 && unit.endsWith('s') ? unit.slice(0, -1) : unit}
                </span>
              </span>
            </span>
          </li>
        ))}
        {rows.length === 0 && (
          <p className="py-4 text-center text-sm text-foreground/50">No entries yet — be the first!</p>
        )}
      </ol>
    </section>
  );
}

export default async function LeaderboardPage() {
  const { user, profile } = await getUserAndProfile();
  if (!user || !profile) redirect('/');
  const settings = await getSettings();
  const supabase = await createClient();

  const [lbRes, progressRes] = await Promise.all([
    supabase.rpc('get_leaderboard'),
    supabase.rpc('get_collective_progress'),
  ]);

  // Raffle ticket counts per nickname. Read with the service client because
  // row level security hides other participants' ticket rows, and only the
  // aggregate (nickname and a count) ever reaches the page.
  const ticketsByNickname = new Map<string, number>();
  try {
    const admin = createAdminClient();
    const [{ data: ticketRows }, { data: people }] = await Promise.all([
      admin.from('raffle_tickets').select('user_id'),
      admin.from('profiles').select('user_id, nickname'),
    ]);
    const nameById = new Map((people ?? []).map((p) => [p.user_id, p.nickname]));
    for (const row of ticketRows ?? []) {
      const nick = nameById.get(row.user_id);
      if (nick) ticketsByNickname.set(nick, (ticketsByNickname.get(nick) ?? 0) + 1);
    }
  } catch (err) {
    console.error('[leaderboard] ticket counts unavailable:', err);
  }

  const lb = (lbRes.data ?? []) as LeaderboardRow[];
  const progress = progressRes.data?.[0] as { total_km: number; participants: number } | undefined;

  const byPoints = [...lb].sort((a, b) => b.total_points - a.total_points);
  const byKm = [...lb].sort((a, b) => b.total_km - a.total_km);
  const byConsistency = [...lb].sort(
    (a, b) => b.current_streak - a.current_streak || b.logging_days - a.logging_days
  );

  return (
    <main className="space-y-5 px-5 py-5">
      <h1 className="text-2xl font-extrabold">Leaderboards</h1>

      {settings && progress && (
        <RouteProgress
          totalKm={Number(progress.total_km)}
          routeTotalKm={Number(settings.route_total_km)}
          routeName={settings.route_name}
          participants={Number(progress.participants)}
        />
      )}

      <Board
        title="⭐ Overall points"
        subtitle="Everything combined — distance, BP logs, weigh-ins and streak bonuses"
        rows={byPoints}
        me={profile.nickname}
        tickets={ticketsByNickname}
        value={(r) => r.total_points}
        unit="pts"
      />
      <Board
        title="🏃 Distance"
        subtitle="Total equivalent kilometers"
        rows={byKm}
        me={profile.nickname}
        tickets={ticketsByNickname}
        value={(r) => r.total_km}
        unit="km"
      />
      <Board
        title="🔥 Consistency"
        subtitle="Current streak — slow and steady wins too!"
        rows={byConsistency}
        me={profile.nickname}
        tickets={ticketsByNickname}
        value={(r) => r.current_streak}
        unit="days"
      />

      <Board
        title="🎟️ Raffle tickets"
        subtitle="Your odds in the live draw — earned from weekly goals, not raw distance"
        rows={[...lb].sort(
          (a, b) => (ticketsByNickname.get(b.nickname) ?? 0) - (ticketsByNickname.get(a.nickname) ?? 0)
        )}
        me={profile.nickname}
        tickets={ticketsByNickname}
        showTickets={false}
        value={(r) => ticketsByNickname.get(r.nickname) ?? 0}
        unit="tickets"
      />

      <p className="pb-4 text-center text-xs text-foreground/40">
        Leaderboards show nicknames only. Health data is never shared.
      </p>
    </main>
  );
}
