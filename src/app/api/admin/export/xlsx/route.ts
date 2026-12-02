import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

type Row = Record<string, unknown>;
type Admin = NonNullable<Awaited<ReturnType<typeof requireAdmin>>['admin']>;

/** Raw tables included as their own sheets, in workbook order. */
const SHEETS: { table: string; sheet: string; key: string }[] = [
  { table: 'profiles', sheet: 'Participants', key: 'user_id' },
  { table: 'bp_logs', sheet: 'Blood pressure', key: 'id' },
  { table: 'exercise_logs', sheet: 'Exercise', key: 'id' },
  { table: 'weight_logs', sheet: 'Weight', key: 'id' },
  { table: 'points_ledger', sheet: 'Points', key: 'id' },
  { table: 'raffle_tickets', sheet: 'Raffle tickets', key: 'id' },
  { table: 'badges', sheet: 'Badges', key: 'id' },
  { table: 'consents', sheet: 'Consents', key: 'id' },
  { table: 'raffle_draws', sheet: 'Raffle draws', key: 'id' },
  { table: 'access_codes', sheet: 'Access codes', key: 'id' },
  { table: 'point_events', sheet: 'Point events', key: 'id' },
];

/** Columns holding a participant id, and the readable nickname column added beside each. */
const USER_COLUMNS: Record<string, string> = {
  user_id: 'nickname',
  used_by: 'used_by_nickname',
  winner_user_id: 'winner_nickname',
};

/** Supabase returns at most 1000 rows per request, so page through. */
async function fetchAll(admin: Admin, table: string, key: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from(table)
      .select('*')
      .order(key)
      .range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...((data ?? []) as Row[]));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

/** Login emails live in Supabase Auth, not in profiles. */
async function fetchEmails(admin: Admin): Promise<Map<string, string>> {
  const emails = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`auth users: ${error.message}`);
    for (const u of data.users) if (u.email) emails.set(u.id, u.email);
    if (data.users.length < 1000) break;
  }
  return emails;
}

function addSheet(wb: ExcelJS.Workbook, name: string, rows: Row[], emptyNote: string) {
  const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
  if (rows.length === 0) {
    ws.addRow([emptyNote]);
    return;
  }
  const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  ws.columns = headers.map((h) => ({ header: h, key: h }));
  for (const r of rows) {
    const out: Row = {};
    for (const h of headers) {
      const v = r[h];
      // Objects (none expected today) would print as [object Object].
      out[h] = v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
    }
    ws.addRow(out);
  }
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE53E3E' } };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
  ws.columns.forEach((col, i) => {
    let width = headers[i].length;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      width = Math.max(width, String(cell.value ?? '').length);
    });
    col.width = Math.min(Math.max(width + 2, 8), 45);
  });
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const avg = (xs: number[]) => (xs.length ? round1(xs.reduce((s, x) => s + x, 0) / xs.length) : null);

export async function GET() {
  const { admin } = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let data: Record<string, Row[]>;
  let emails = new Map<string, string>();
  try {
    const results = await Promise.all(SHEETS.map((s) => fetchAll(admin, s.table, s.key)));
    data = Object.fromEntries(SHEETS.map((s, i) => [s.table, results[i]]));
  } catch (err) {
    console.error('[export xlsx]', err);
    return NextResponse.json({ error: 'Export failed.' }, { status: 500 });
  }
  try {
    emails = await fetchEmails(admin);
  } catch (err) {
    // Emails are a convenience for sending certificates. Export the rest anyway.
    console.error('[export xlsx] emails unavailable:', err);
  }

  const profiles = data.profiles;
  const nickById = new Map(profiles.map((p) => [p.user_id as string, p.nickname as string]));

  // ---- Per-participant summary ----
  const by = <T,>(rows: Row[], fn: (r: Row) => T) => {
    const m = new Map<string, T[]>();
    for (const r of rows) {
      const id = r.user_id as string;
      if (!m.has(id)) m.set(id, []);
      m.get(id)!.push(fn(r));
    }
    return m;
  };
  const points = by(data.points_ledger, (r) => Number(r.points));
  const km = by(data.exercise_logs, (r) => Number(r.equivalent_km));
  const sbp = by(data.bp_logs, (r) => Number(r.sbp));
  const dbp = by(data.bp_logs, (r) => Number(r.dbp));
  const weights = by(data.weight_logs, (r) => ({
    kg: Number(r.weight_kg),
    at: String(r.logged_at ?? r.local_date),
  }));
  const tickets = by(data.raffle_tickets, () => 1);
  const badges = by(data.badges, (r) => String(r.badge_key));

  const summary = profiles.map((p) => {
    const id = p.user_id as string;
    const w = (weights.get(id) ?? []).sort((a, b) => a.at.localeCompare(b.at));
    const latest = w.length ? w[w.length - 1].kg : null;
    const baseline = p.weight_kg_baseline != null ? Number(p.weight_kg_baseline) : null;
    const age = p.dob
      ? Math.floor((Date.now() - new Date(String(p.dob)).getTime()) / (365.25 * 86400000))
      : null;
    return {
      nickname: p.nickname,
      first_name: p.first_name ?? null,
      middle_name: p.middle_name ?? null,
      last_name: p.last_name ?? null,
      full_name: p.full_name,
      email: emails.get(id) ?? null,
      phone: p.contact ?? null,
      sex: p.sex,
      age,
      position: p.position ?? null,
      specialty: p.specialty ?? null,
      institution: p.institution ?? null,
      city: p.city ?? null,
      state: p.state ?? null,
      total_points: (points.get(id) ?? []).reduce((s, x) => s + x, 0),
      total_km: round1((km.get(id) ?? []).reduce((s, x) => s + x, 0)),
      exercise_sessions: (km.get(id) ?? []).length,
      bp_readings: (sbp.get(id) ?? []).length,
      avg_sbp: avg(sbp.get(id) ?? []),
      avg_dbp: avg(dbp.get(id) ?? []),
      weigh_ins: w.length,
      baseline_weight_kg: baseline,
      latest_weight_kg: latest,
      weight_change_kg: baseline != null && latest != null ? round1(latest - baseline) : null,
      logging_days: p.logging_days ?? 0,
      current_streak: p.current_streak ?? 0,
      longest_streak: p.longest_streak ?? 0,
      raffle_tickets: (tickets.get(id) ?? []).length,
      badges_earned: (badges.get(id) ?? []).length,
      badges: (badges.get(id) ?? []).join(', '),
      research_consent: p.research_consent ? 'yes' : 'no',
      email_reminders: p.email_reminders ? 'yes' : 'no',
      registered_at: p.created_at,
    };
  });
  summary.sort((a, b) => b.total_points - a.total_points || b.total_km - a.total_km);
  const ranked = summary.map((s, i) => ({ rank: i + 1, ...s }));

  // Raw sheets: put a nickname beside every participant id so they read without lookups.
  const withNicknames = (rows: Row[]) =>
    rows.map((r) => {
      const out: Row = {};
      for (const [k, v] of Object.entries(r)) {
        out[k] = v;
        const nickCol = USER_COLUMNS[k];
        if (nickCol) out[nickCol] = v ? (nickById.get(String(v)) ?? '') : '';
      }
      return out;
    });

  // ---- Build the workbook ----
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Virtual Run Challenge';
  wb.created = new Date();

  const exportedAt = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const about = wb.addWorksheet('Read me');
  about.columns = [{ width: 22 }, { width: 90 }];
  const lines: [string, string][] = [
    ['Virtual Run Challenge', 'Full data export'],
    ['Exported', exportedAt],
    ['Participants', String(profiles.length)],
    ['', ''],
    ['CONFIDENTIAL', 'Contains names, emails, phone numbers and health readings. Store securely.'],
    ['Research use', 'Use only rows with research_consent = yes, and remove names and contact details first.'],
    ['', ''],
    ['Summary', 'One row per participant with totals, ranked by points. Start here.'],
    ['Participants', 'Everything each participant entered at registration.'],
    ['Blood pressure', 'Every BP reading. Photos are never stored, only the numbers.'],
    ['Exercise', 'Every exercise log. equivalent_km is the distance used for scoring.'],
    ['Weight', 'Every weigh-in.'],
    ['Points', 'Every point awarded and why.'],
    ['Raffle tickets', 'Every ticket earned (one row per ticket).'],
    ['Badges', 'Every badge earned.'],
    ['Consents', 'Consent records with version and timestamp.'],
    ['Raffle draws', 'Winners drawn on the lucky wheel.'],
    ['Access codes', 'Codes issued and who redeemed them.'],
    ['Point events', 'Scheduled bonus-point windows.'],
    ['', ''],
    ['Times', 'All timestamps are UTC.'],
  ];
  for (const l of lines) about.addRow(l);
  about.getColumn(1).font = { bold: true };
  about.getRow(1).font = { bold: true, size: 14 };
  about.getRow(5).font = { bold: true, color: { argb: 'FFE53E3E' } };

  addSheet(wb, 'Summary', ranked, 'No participants yet.');
  for (const s of SHEETS) {
    addSheet(wb, s.sheet, withNicknames(data[s.table]), `No ${s.sheet.toLowerCase()} yet.`);
  }

  const buffer = await wb.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="virtual-run-challenge-all-data-${stamp}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  });
}
