import Link from 'next/link';

// Participant information sheet and consent notice.
// ORGANIZERS: replace ORGANIZER_CONTACT with a real address before launch.
const ORGANIZER_CONTACT = 'the symposium organizing team';

export const metadata = {
  title: 'Participant information and consent',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-brand">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-foreground/80">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 pb-20">
      <h1 className="text-2xl font-extrabold">Participant information and consent</h1>
      <p className="mt-2 text-sm text-foreground/60">
        Virtual Run Challenge, run alongside the Hypertension Symposium. Please read this before
        joining. You can return to it any time from your dashboard.
      </p>

      <Section title="What this is">
        <p>
          The Virtual Run Challenge is a two month health engagement program held before the
          Hypertension Symposium. You record your own blood pressure, physical activity and weight,
          and you earn points, badges and prize draw tickets for taking part.
        </p>
        <p>
          Taking part is entirely voluntary. You may stop at any time, and you may ask for your
          data to be deleted at any time, without giving a reason and without affecting your
          symposium attendance.
        </p>
      </Section>

      <Section title="What we collect">
        <p>When you register we collect:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your name, nickname, date of birth and sex</li>
          <li>Your height and your starting weight</li>
          <li>Your position, education, race, ethnicity, city and institution</li>
          <li>Your phone number, and the email address attached to your Google account</li>
        </ul>
        <p>While the challenge runs we store every entry you make:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Blood pressure readings: systolic, diastolic, pulse, which arm you used, and the date
            and time of the reading
          </li>
          <li>Exercise: activity type, distance, duration and the date</li>
          <li>Weight: your weight and the date</li>
          <li>
            If you use the photo feature, the photograph you take of your home monitor screen
          </li>
        </ul>
      </Section>

      <Section title="Who can see your data">
        <p>
          <strong>Other participants cannot see your health data.</strong> Public leaderboards show
          only your nickname, your points, your distance and your streak. They never show blood
          pressure, weight, demographics or your real name.
        </p>
        <p>
          <strong>The organizing team can see everything you enter</strong>, including your name and
          contact details. This is necessary to run the challenge, verify entries and award prizes.
        </p>
        <p>
          If you win a prize, your name will be read out at the symposium so you can collect it.
        </p>
      </Section>

      <Section title="Where your data is stored">
        <p>
          Your data is held in a secured database hosted by Supabase on servers in the United
          States, and the website runs on Vercel. Access is restricted to the organizing team.
          Technical safeguards prevent any participant account from reading another participant
          record.
        </p>
        <p>
          <strong>If you use the blood pressure photo feature</strong>, the photograph of your
          monitor is sent to Anthropic, an artificial intelligence provider, which reads the numbers
          on the screen and returns them to you for checking. The photograph contains only your
          monitor display. You can avoid this entirely by typing your readings in by hand, which
          works exactly the same way for points and prizes.
        </p>
      </Section>

      <Section title="Future research (optional, and separate)">
        <p>
          We may wish to analyze the information collected here to better understand blood pressure
          and physical activity in our community, and to publish what we learn.
        </p>
        <p>
          This is <strong>optional</strong>. At registration there is a separate tick box for it.
          You can join the challenge, earn points and win prizes without agreeing to research use,
          and your choice will not be visible to anyone else.
        </p>
        <p>
          If you do agree, any analysis or publication uses <strong>de-identified</strong> data.
          Your name, nickname, contact details and email are removed, and results are reported for
          groups rather than individuals, so no reader can identify you.
        </p>
      </Section>

      <Section title="Risks and benefits">
        <p>
          There is no physical risk from taking part beyond the normal risks of the exercise you
          choose to do. Please take medical advice before starting new or more intense activity,
          particularly if you have heart disease, uncontrolled high blood pressure, or symptoms
          during exertion.
        </p>
        <p>
          The main privacy risk is that health information is being stored electronically. We reduce
          it with the measures described above, though no system can promise perfect security.
        </p>
        <p>
          This program is not a substitute for medical care. The app does not diagnose or treat
          anything, and the organizers do not monitor your readings in real time. If a reading is
          very high the app will tell you to rest and measure again, and to seek urgent care if it
          stays high or you feel unwell. Always act on your own clinician advice.
        </p>
      </Section>

      <Section title="Your choices">
        <ul className="list-disc space-y-1 pl-5">
          <li>You can withdraw from the challenge at any time</li>
          <li>You can ask to see the data held about you, and you can download it yourself at any time from your dashboard</li>
          <li>You can ask for your data to be deleted</li>
          <li>You can change your mind about research use by contacting the organizers</li>
          <li>You can turn reminder emails on or off from your dashboard</li>
        </ul>
        <p>
          To make any of these requests, contact {ORGANIZER_CONTACT}.
        </p>
      </Section>

      <Section title="Questions">
        <p>
          If anything here is unclear, please ask {ORGANIZER_CONTACT} before you register. Do not
          agree to anything you do not understand.
        </p>
      </Section>

      <div className="mt-10 flex gap-3">
        <Link href="/register"
          className="rounded-full bg-brand px-6 py-3 font-bold text-white shadow">
          Back to registration
        </Link>
        <Link href="/"
          className="rounded-full bg-white px-6 py-3 font-bold shadow ring-1 ring-black/10">
          Home
        </Link>
      </div>
    </main>
  );
}
