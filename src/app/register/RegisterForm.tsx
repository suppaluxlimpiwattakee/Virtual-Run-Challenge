'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SignOutButton } from '@/components/SignOutButton';
import {
  EDUCATION_OPTIONS,
  STATE_OPTIONS,
  ETHNICITY_OPTIONS,
  POSITION_OPTIONS,
  SPECIALTY_OPTIONS,
  RACE_OPTIONS,
} from '@/lib/constants';

export default function RegisterForm({
  consentedAt,
  research,
}: {
  consentedAt: string;
  research: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    access_code: '',
    first_name: '',
    middle_name: '',
    last_name: '',
    nickname: '',
    dob: '',
    sex: '',
    height_cm: '',
    weight_kg_baseline: '',
    position: '',
    specialty: '',
    education: '',
    race: '',
    ethnicity: '',
    city: '',
    state: '',
    institution: '',
    contact: '',
    email_reminders: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const bmi = useMemo(() => {
    const h = Number(form.height_cm) / 100;
    const w = Number(form.weight_kg_baseline);
    if (!h || !w) return null;
    return Math.round((w / (h * h)) * 10) / 10;
  }, [form.height_cm, form.weight_kg_baseline]);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, consent: true, research_consent: research }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? 'Something went wrong.');
      return;
    }
    router.push('/dashboard');
    router.refresh();
  }

  const input =
    'w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base shadow-sm focus:border-brand focus:outline-none';
  const label = 'mb-1 block text-sm font-semibold text-foreground/80';

  return (
    <main className="mx-auto max-w-md px-5 py-8 pb-16">
      <div className="text-center">
        <div className="text-5xl">👋</div>
        <h1 className="mt-2 text-2xl font-extrabold text-brand">Welcome! Let’s get you set up</h1>
        <p className="mt-1 text-sm text-foreground/60">
          One-time registration — takes about a minute.
        </p>
      </div>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="rounded-xl border-2 border-brand/30 bg-brand/5 p-4">
          <label className={label}>Access code *</label>
          <input required className={input + ' font-mono uppercase tracking-widest'}
            value={form.access_code} placeholder="XXXX-XXXX" maxLength={9}
            onChange={(e) => set('access_code', e.target.value.toUpperCase())} />
          <p className="mt-1.5 text-xs text-foreground/60">
            The challenge is included with your symposium registration — your access code is in
            your registration confirmation. Can&apos;t find it? Contact the organizers.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>First name *</label>
            <input required className={input} value={form.first_name} autoComplete="given-name"
              onChange={(e) => set('first_name', e.target.value)} placeholder="Jane" />
          </div>
          <div>
            <label className={label}>Last name *</label>
            <input required className={input} value={form.last_name} autoComplete="family-name"
              onChange={(e) => set('last_name', e.target.value)} placeholder="Doe" />
          </div>
        </div>
        <div>
          <label className={label}>Middle name</label>
          <input className={input} value={form.middle_name} autoComplete="additional-name"
            onChange={(e) => set('middle_name', e.target.value)} placeholder="Optional" />
        </div>
        <div>
          <label className={label}>Nickname (shown on leaderboards) *</label>
          <input required className={input} value={form.nickname} maxLength={24}
            onChange={(e) => set('nickname', e.target.value)} placeholder="SpeedyJane" />
          <p className="mt-1 text-xs text-foreground/50">
            This is the only name other participants will ever see.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Date of birth *</label>
            <input required type="date" className={input} value={form.dob}
              onChange={(e) => set('dob', e.target.value)} />
          </div>
          <div>
            <label className={label}>Sex *</label>
            <select required className={input} value={form.sex}
              onChange={(e) => set('sex', e.target.value)}>
              <option value="">Select…</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Height (cm) *</label>
            <input required type="number" step="0.1" min={90} max={250} className={input}
              value={form.height_cm} onChange={(e) => set('height_cm', e.target.value)} />
          </div>
          <div>
            <label className={label}>Weight (kg) *</label>
            <input required type="number" step="0.1" min={25} max={300} className={input}
              value={form.weight_kg_baseline}
              onChange={(e) => set('weight_kg_baseline', e.target.value)} />
          </div>
        </div>

        {bmi && (
          <div className="animate-pop-in rounded-xl bg-accent/10 px-4 py-3 text-sm">
            Your BMI: <strong>{bmi}</strong>{' '}
            <span className="text-foreground/60">
              — this is your starting point. We’ll track your trend from here!
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Position *</label>
            <select required className={input} value={form.position}
              onChange={(e) => {
                // Clear any specialty from the previous position, since the
                // available choices change with it.
                setForm((f) => ({ ...f, position: e.target.value, specialty: '' }));
              }}>
              <option value="">Select…</option>
              {POSITION_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Education *</label>
            <select required className={input} value={form.education}
              onChange={(e) => set('education', e.target.value)}>
              <option value="">Select…</option>
              {EDUCATION_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
        {SPECIALTY_OPTIONS[form.position] && (
          <div className="animate-pop-in">
            <label className={label}>
              {form.position === 'Student' ? 'Field of study' : 'Specialty'} *
            </label>
            <select required className={input} value={form.specialty}
              onChange={(e) => set('specialty', e.target.value)}>
              <option value="">Select…</option>
              {SPECIALTY_OPTIONS[form.position].map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Race *</label>
            <select required className={input} value={form.race}
              onChange={(e) => set('race', e.target.value)}>
              <option value="">Select…</option>
              {RACE_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Ethnicity *</label>
            <select required className={input} value={form.ethnicity}
              onChange={(e) => set('ethnicity', e.target.value)}>
              <option value="">Select…</option>
              {ETHNICITY_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>City</label>
            <input className={input} value={form.city} autoComplete="address-level2"
              placeholder="Irvine" onChange={(e) => set('city', e.target.value)} />
          </div>
          <div>
            <label className={label}>State</label>
            <select className={input} value={form.state} autoComplete="address-level1"
              onChange={(e) => set('state', e.target.value)}>
              <option value="">Select…</option>
              {STATE_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={label}>Institution / workplace</label>
          <input className={input} value={form.institution}
            onChange={(e) => set('institution', e.target.value)} />
        </div>
        <div>
          <label className={label}>Phone number</label>
          <input type="tel" inputMode="tel" autoComplete="tel" className={input}
            value={form.contact} placeholder="(555) 123-4567"
            onChange={(e) => set('contact', e.target.value)} />
        </div>

        <div className="rounded-xl border border-accent/40 bg-accent/5 p-4 text-sm">
          <p className="font-bold text-accent">✓ Consent recorded</p>
          <p className="mt-1 text-xs text-foreground/70">
            You agreed to take part on {new Date(consentedAt).toLocaleDateString()}.
            {research
              ? ' You also agreed to optional research use of your de-identified data.'
              : ' You did not opt in to research use, which does not affect your participation.'}{' '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer"
              className="font-semibold underline">
              Review the information sheet
            </a>
          </p>
        </div>

        <label className="flex items-start gap-2 rounded-xl border border-black/10 bg-white p-4 text-sm">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-brand"
            checked={form.email_reminders}
            onChange={(e) => set('email_reminders', e.target.checked)} />
          <span>
            <strong>📧 Email me a friendly reminder</strong> if I haven&apos;t logged for a few
            days (max one per week — you can turn this off anytime from your dashboard).
          </span>
        </label>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <button type="submit" disabled={saving}
          className="w-full rounded-full bg-brand py-4 text-lg font-bold text-white shadow-lg transition active:scale-95 disabled:opacity-60">
          {saving ? 'Joining…' : 'Join the challenge 🚀'}
        </button>

        <p className="pb-4 text-center text-xs text-foreground/50">
          Signed in with the wrong account?{' '}
          <SignOutButton
            label="Sign out"
            className="font-semibold underline hover:text-foreground disabled:opacity-50"
          />
        </p>
      </form>
    </main>
  );
}
