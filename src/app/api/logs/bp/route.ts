import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { BP_LIMITS, BP_SECOND_MIN_GAP_HOURS, POINTS } from '@/lib/constants';
import { isValidDateString } from '@/lib/dates';
import {
  addPoints,
  awardWeeklyTickets,
  checkBpImproverBadge,
  checkFirstLogBadge,
  checkPerfectWeekBadge,
  loadSettings,
  multiplierFor,
  updateStreak,
  validateChallengeDate,
} from '@/lib/gamification';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const sbp = Number(body.sbp);
  const dbp = Number(body.dbp);
  const pulse = body.pulse != null && body.pulse !== '' ? Number(body.pulse) : null;
  const arm = body.arm === 'L' || body.arm === 'R' ? body.arm : null;
  const source = body.source === 'photo' ? 'photo' : 'manual';
  const localDate = body.local_date;

  if (!Number.isInteger(sbp) || sbp < BP_LIMITS.sbp.min || sbp > BP_LIMITS.sbp.max)
    return NextResponse.json({ error: `Systolic must be ${BP_LIMITS.sbp.min}–${BP_LIMITS.sbp.max}.` }, { status: 400 });
  if (!Number.isInteger(dbp) || dbp < BP_LIMITS.dbp.min || dbp > BP_LIMITS.dbp.max)
    return NextResponse.json({ error: `Diastolic must be ${BP_LIMITS.dbp.min}–${BP_LIMITS.dbp.max}.` }, { status: 400 });
  if (dbp >= sbp)
    return NextResponse.json({ error: 'Diastolic must be lower than systolic.' }, { status: 400 });
  if (pulse !== null && (!Number.isInteger(pulse) || pulse < BP_LIMITS.pulse.min || pulse > BP_LIMITS.pulse.max))
    return NextResponse.json({ error: `Pulse must be ${BP_LIMITS.pulse.min}–${BP_LIMITS.pulse.max}.` }, { status: 400 });
  if (!isValidDateString(localDate))
    return NextResponse.json({ error: 'Invalid date.' }, { status: 400 });

  const admin = createAdminClient();
  const settings = await loadSettings(admin);
  const dateError = validateChallengeDate(localDate, settings);
  if (dateError) return NextResponse.json({ error: dateError }, { status: 400 });

  // Up to two scoring BP readings per local day: the first is worth
  // POINTS.PER_BP_LOG, a later one POINTS.PER_BP_SECOND, so a morning and an
  // afternoon measurement total 3 points. The second must be at least
  // BP_SECOND_MIN_GAP_HOURS after the first, so two taps in a row score once.
  const measuredAt = new Date();
  const { data: scoringToday } = await admin
    .from('bp_logs')
    .select('measured_at')
    .eq('user_id', user.id)
    .eq('local_date', localDate)
    .eq('is_scoring', true)
    .order('measured_at', { ascending: true });

  const priorScoring = scoringToday ?? [];
  let isScoring = false;
  let basePoints = 0;
  let notScoringReason: string | null = null;

  if (priorScoring.length === 0) {
    isScoring = true;
    basePoints = POINTS.PER_BP_LOG;
  } else if (priorScoring.length === 1) {
    const gapHours =
      (measuredAt.getTime() - new Date(priorScoring[0].measured_at).getTime()) / 3_600_000;
    if (gapHours >= BP_SECOND_MIN_GAP_HOURS) {
      isScoring = true;
      basePoints = POINTS.PER_BP_SECOND;
    } else {
      const wait = Math.ceil(BP_SECOND_MIN_GAP_HOURS - gapHours);
      notScoringReason = `Your next reading scores in about ${wait} hour${wait === 1 ? '' : 's'}.`;
    }
  } else {
    notScoringReason = 'You have already earned the maximum 3 points from readings today.';
  }

  const { data: log, error } = await admin
    .from('bp_logs')
    .insert({
      user_id: user.id,
      sbp,
      dbp,
      pulse,
      arm,
      measured_at: measuredAt.toISOString(),
      local_date: localDate,
      source,
      is_scoring: isScoring,
    })
    .select('id')
    .single();
  if (error || !log)
    return NextResponse.json({ error: 'Could not save the reading.' }, { status: 500 });

  let pointsEarned = 0;
  const newBadges: string[] = [];
  if (isScoring) {
    const { factor } = await multiplierFor(admin, settings, localDate);
    pointsEarned = basePoints * factor;
    await addPoints(admin, user.id, pointsEarned, 'bp_log', 'bp_logs', log.id, localDate);
    newBadges.push(...(await checkFirstLogBadge(admin, user.id)));
    newBadges.push(...(await updateStreak(admin, user.id, localDate)));
    newBadges.push(...(await checkPerfectWeekBadge(admin, user.id, localDate)));
  }
  newBadges.push(...(await checkBpImproverBadge(admin, user.id, localDate)));
  const newTickets = await awardWeeklyTickets(admin, user.id, localDate);

  return NextResponse.json({
    ok: true,
    points: pointsEarned,
    scoring: isScoring,
    reason: notScoringReason,
    newBadges,
    newTickets,
  });
}
