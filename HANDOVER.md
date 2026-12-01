# Virtual Run Challenge: project handover

A two month pre symposium health engagement web app. Participants log blood
pressure, exercise and weight, earn points, badges and raffle tickets, and
winners are announced live at the Hypertension Symposium.

## What runs where

| Piece | Service | Notes |
|---|---|---|
| Web app | Vercel | https://virtual-run-challenge.vercel.app |
| Source code | GitHub | suppaluxlimpiwattakee/Virtual-Run-Challenge |
| Database, sign in, photo storage | Supabase | Free tier |
| BP photo reading | Anthropic API | Server side only. The photo is read and discarded, never stored |

Vercel rebuilds and redeploys automatically whenever code is pushed to the
`main` branch on GitHub.

## CRITICAL: free Supabase projects pause

A free Supabase project pauses after about one week with no activity, and a
project left paused long enough is deleted. When it pauses, the database
hostname stops resolving and the app can no longer sign anyone in.

This has already happened once to this project.

Before and during the live challenge, either:

1. Upgrade Supabase to a paid plan (projects never auto pause), or
2. Open the Supabase dashboard at least weekly and restore it if paused.

If the project is paused, click Restore in the dashboard. Data and settings
come back unchanged and no keys need updating.

## Setting up a development machine

1. Install Node.js 22 or newer.
2. Clone the repository and run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the real values from the
   Supabase dashboard (Settings, then API) and the Anthropic console.
4. Run `npm run dev` and open http://localhost:3000.

### Corporate antivirus note

Norton and similar antivirus products inspect encrypted traffic using their own
certificate, which Node.js does not trust by default. The result is every login
silently failing. `src/instrumentation.ts` fixes this by trusting the Windows
certificate store at startup. If a different machine hits the same problem, that
file is where to look.

## Database setup

Paste `supabase/setup-all.sql` into the Supabase SQL editor and press Run. That
single file builds the whole database and is safe to run more than once.

It is simply `schema.sql` (tables, row level security, leaderboard functions)
followed by `migration-v2.sql` (demographics, access codes, scheduled point
events, weekly ticket goals, email reminders). Those two files are kept for
reference, but `setup-all.sql` is the one to run.


## Privacy and security model

- Row level security is enforced on every table. A participant can only read
  their own rows.
- Photographs of blood pressure monitors are never stored. The image is sent
  once for reading, and only the numbers the participant confirms are saved.
- Leaderboards come from a database function that returns only nickname,
  points, distance and streak. Blood pressure, weight, demographics and names
  are never exposed to other participants.
- All scoring happens server side. The browser cannot award itself points.
- Admin status lives in the database and cannot be set from inside the app.
- Registration requires a one time access code, which ties challenge access to
  paid symposium registration.
- Participants may separately opt in to research use of their de identified
  data. That consent is recorded per person in `profiles.research_consent`.

## Granting admin access

The person must sign in with Google and finish registration first, so their
profile exists. Then, from the project folder:

```
npm run make-admin -- --list          # see everyone registered
npm run make-admin -- Nickname        # grant admin
npm run make-admin -- Nickname --revoke
```

Admins get an Admin link in the app with: overview, cohort charts, participant
table, access codes, settings, the lucky wheel raffle and final results.

## Running the challenge

1. Admin, then Settings: set the start and end dates, the collective route name
   and total km, and paste the symposium promo video, how to use video and
   symposium registration links.
2. Admin, then Codes: generate one access code per paid registrant and include
   each code in their registration confirmation. Export as CSV for mail merge.
3. Optionally schedule point events, for example a mid point double points
   weekend, in Settings.
4. During the challenge, watch Admin, then Charts for cohort blood pressure
   trends and participation.
5. At the symposium, use Admin, then Raffle for the lucky wheel, and Admin,
   then Results for the champions and export.

## Scoring rules

Points: 1 per equivalent km, 2 for the first blood pressure reading of the day
and 1 more for a second reading taken at least 4 hours later (3 per day at
most), 5 per weekly weigh in, plus 20 every seventh consecutive day logged.
Further readings are stored for the trend chart but score nothing.

Equivalent km: running and walking count 1 to 1, cycling counts 0.4, and other
activity counts roughly 1 km per 10 minutes.

Raffle tickets come from achievable weekly goals rather than raw volume, so a
casual walker can accumulate tickets at nearly the same rate as a runner:
blood pressure on four or more days, activity on three or more days or 10 km
total, a weekly weigh in, and a bonus ticket for achieving all three.

Streaks forgive one missed day per rolling week, so a single busy day does not
erase weeks of consistency.

## Email reminders

Reminders are opt in, off by default, and limited to at most one per person per
six days. They only send once `RESEND_API_KEY` and `CRON_SECRET` are set in the
Vercel environment. The schedule lives in `vercel.json` and the logic in
`src/app/api/cron/reminders/route.ts`.

## Before going live

- [ ] Run both SQL files in Supabase.
- [ ] Decide on the Supabase paid plan or a weekly check, so it cannot pause.
- [ ] Delete any demo or test participants.
- [ ] Set the real challenge start and end dates.
- [ ] Generate and distribute access codes.
- [ ] Confirm IRB status before enrolling anyone, if the collected data will be
      used for research or publication.
- [ ] Test a full sign up on a phone, start to finish, with a real access code.
