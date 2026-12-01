// The participant information sheet. Rendered read-only at /privacy and with
// acceptance checkboxes at /consent, so the text a participant agrees to is
// always exactly the text on file.
//
// IMPORTANT: bump CONSENT_VERSION whenever the wording below changes in a way
// that affects what someone is agreeing to. Stored on every consent record so
// you can prove which document each participant accepted.
export const CONSENT_VERSION = '2026-12-01b';

// ORGANIZERS: replace with a real email or phone before launch.
export const ORGANIZER_CONTACT = 'the symposium organizing team';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-brand">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-foreground/80">{children}</div>
    </section>
  );
}

export function ConsentDocument() {
  return (
    <div>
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
          monitor is sent once to Anthropic, an artificial intelligence provider, which reads the
          numbers on the screen and returns them to you for checking. Only the numbers you confirm
          are saved. <strong>The photograph itself is never stored</strong>, not by us and not in
          your account, and it is discarded as soon as the reading is returned. You can avoid using
          this feature entirely by typing your readings in by hand, which works exactly the same way
          for points and prizes.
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
    </div>
  );
}
