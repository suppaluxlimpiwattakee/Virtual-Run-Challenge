import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserAndProfile, getSettings } from '@/lib/auth';
import { RouteProgress } from '@/components/RouteProgress';
import type { LeaderboardRow } from '@/lib/types';

/** A division is a cohort participants are ranked inside of. */
type Division = {
  /** URL value, e.g. "role:Physician" or "spec:Nephrology". */
  key: string;
  label: string;
  /** "role" divisions come from position, "spec" from specialty. */
  kind: 'role' | 'spec';
  count: number;
};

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
          <p className="py-4 text-center text-sm text-foreground/50">
            Nobody in this division has logged yet — be the first!
          </p>
        )}
      </ol>
    </section>
  );
}

/** One row of division chips. Server rendered, so filtering is a plain link. */
function DivisionChips({
  divisions,
  active,
  mine,
}: {
  divisions: Division[];
  active: string;
  mine: Set<string>;
}) {
  const chip = (key: string, label: string, count: number | null, isMine: boolean) => (
    <Link
      key={key}
      href={key === 'all' ? '/leaderboard' : `/leaderboard?div=${encodeURIComponent(key)}`}
      scroll={false}
      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        active === key
          ? 'bg-brand text-white shadow-sm'
          : 'bg-black/[0.04] text-foreground/70 hover:bg-black/[0.08]'
      }`}
    >
      {label}
      {isMine && <span className={active === key ? 'opacity-80' : 'text-brand'}> ★</span>}
      {count != null && (
        <span className={active === key ? 'opacity-70' : 'text-foreground/40'}> {count}</span>
      )}
    </Link>
  );

  const roles = divisions.filter((d) => d.kind === 'role');
  const specs = divisions.filter((d) => d.kind === 'spec');

  return (
    <div className="space-y-2.5 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold">Division</h2>
        <p className="text-[11px] text-foreground/45">★ your division</p>
      </div>
      <div className="flex flex-wrap gap-1.5">{chip('all', 'Everyone', null, false)}</div>
      {roles.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground/40">
            By role
          </p>
          <div className="flex flex-wrap gap-1.5">
            {roles.map((d) => chip(d.key, d.label, d.count, mine.has(d.key)))}
          </div>
        </div>
      )}
      {specs.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground/40">
            By specialty
          </p>
          <div className="flex flex-wrap gap-1.5">
            {specs.map((d) => chip(d.key, d.label, d.count, mine.has(d.key)))}
          </div>
        </div>
      )}
    </div>
  );
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ div?: string }>;
}) {
  const { user, profile } = await getUserAndProfile();
  if (!user || !profile) redirect('/');
  const settings = await getSettings();
  const supabase = await createClient();
  const { div } = await searchParams;

  const [lbRes, progressRes] = await Promise.all([
    supabase.rpc('get_leaderboard'),
    supabase.rpc('get_collective_progress'),
  ]);

  // Raffle ticket counts and division membership per nickname. Read with the
  // service client because row level security hides other participants' rows,
  // and only aggregates (a nickname, a count, a division label) reach the page.
  const ticketsByNickname = new Map<string, number>();
  const roleByNickname = new Map<string, string>();
  const specByNickname = new Map<string, string>();
  try {
    const admin = createAdminClient();
    type Person = {
      user_id: string;
      nickname: string;
      position?: string | null;
      specialty?: string | null;
    };
    // The division columns arrived in migrations v4/v6. If a database has not
    // run them yet the select would fail and take the ticket counts down with
    // it, so fall back to the columns that have always existed.
    const [{ data: ticketRows }, peopleRes] = await Promise.all([
      admin.from('raffle_tickets').select('user_id'),
      admin.from('profiles').select('user_id, nickname, position, specialty'),
    ]);
    let people = (peopleRes.data ?? []) as Person[];
    if (peopleRes.error) {
      console.warn('[leaderboard] division columns missing, falling back:', peopleRes.error.message);
      const basic = await admin.from('profiles').select('user_id, nickname');
      people = (basic.data ?? []) as Person[];
    }
    const nameById = new Map(people.map((p) => [p.user_id, p.nickname]));
    for (const p of people) {
      if (p.position) roleByNickname.set(p.nickname, p.position);
      if (p.specialty) specByNickname.set(p.nickname, p.specialty);
    }
    for (const row of ticketRows ?? []) {
      const nick = nameById.get(row.user_id);
      if (nick) ticketsByNickname.set(nick, (ticketsByNickname.get(nick) ?? 0) + 1);
    }
  } catch (err) {
    console.error('[leaderboard] ticket counts unavailable:', err);
  }

  const lb = (lbRes.data ?? []) as LeaderboardRow[];
  const progress = progressRes.data?.[0] as { total_km: number; participants: number } | undefined;

  // ---- Divisions, built from who is actually on the board ----
  const tally = (m: Map<string, string>, kind: 'role' | 'spec') => {
    const counts = new Map<string, number>();
    for (const r of lb) {
      const label = m.get(r.nickname);
      if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([label, count]): Division => ({ key: `${kind}:${label}`, label, kind, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  };
  const divisions = [...tally(roleByNickname, 'role'), ...tally(specByNickname, 'spec')];

  const mine = new Set<string>();
  if (profile.position) mine.add(`role:${profile.position}`);
  if (profile.specialty) mine.add(`spec:${profile.specialty}`);

  // An unknown or emptied division falls back to Everyone rather than 404ing.
  const active = div && divisions.some((d) => d.key === div) ? div : 'all';
  const activeDivision = divisions.find((d) => d.key === active);
  const inDivision = activeDivision
    ? lb.filter((r) => {
        const map = activeDivision.kind === 'role' ? roleByNickname : specByNickname;
        return map.get(r.nickname) === activeDivision.label;
      })
    : lb;
  const scope = activeDivision ? ` in ${activeDivision.label}` : '';

  const byPoints = [...inDivision].sort((a, b) => b.total_points - a.total_points);
  const byKm = [...inDivision].sort((a, b) => b.total_km - a.total_km);
  const byConsistency = [...inDivision].sort(
    (a, b) => b.current_streak - a.current_streak || b.logging_days - a.logging_days
  );
  const byTickets = [...inDivision].sort(
    (a, b) => (ticketsByNickname.get(b.nickname) ?? 0) - (ticketsByNickname.get(a.nickname) ?? 0)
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

      {divisions.length > 0 && <DivisionChips divisions={divisions} active={active} mine={mine} />}

      {activeDivision && (
        <p className="rounded-xl bg-brand/10 px-4 py-2.5 text-sm font-semibold text-brand">
          Ranking within {activeDivision.label} ({activeDivision.count}{' '}
          {activeDivision.count === 1 ? 'participant' : 'participants'})
        </p>
      )}

      <Board
        title="⭐ Overall points"
        subtitle={`Everything combined${scope} — distance, BP logs, weigh-ins and streak bonuses`}
        rows={byPoints}
        me={profile.nickname}
        tickets={ticketsByNickname}
        value={(r) => r.total_points}
        unit="pts"
      />
      <Board
        title="🏃 Distance"
        subtitle={`Total equivalent kilometers${scope}`}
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
        rows={byTickets}
        me={profile.nickname}
        tickets={ticketsByNickname}
        showTickets={false}
        value={(r) => ticketsByNickname.get(r.nickname) ?? 0}
        unit="tickets"
      />

      <p className="pb-4 text-center text-xs text-foreground/40">
        Leaderboards show nicknames only. Health data is never shared. Prizes are drawn from the
        overall standings, so a division view is for comparison, not a separate prize.
      </p>
    </main>
  );
}
