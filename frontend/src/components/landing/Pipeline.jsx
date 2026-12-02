import ScrollReveal from '../vendor/reactbits/ScrollReveal';
import { StickyCardStack } from '../vendor/skiper/StickyCardStack';

const STEPS = [
  {
    id: 'report',
    title: 'Report the session',
    body: 'The centre manager enters how many trainees attended, picks the session time and attaches a classroom photo.',
    facts: ['Session time defaults to now', 'Managers can only report for their own centre'],
    tone: 'bg-paper-raised text-ink'
  },
  {
    id: 'check',
    title: 'Check the evidence',
    body: 'The photo is opened and checked before anything is stored. Its fingerprint is compared with earlier uploads from the same centre.',
    facts: ['JPEG or PNG, confirmed by opening the file', 'Up to 10 MB and 4000 × 4000 pixels', 'The same photo twice at one centre is refused', 'Saved under a server-generated name'],
    tone: 'bg-blue text-paper'
  },
  {
    id: 'detect',
    title: 'Count people and equipment',
    body: 'An object detector estimates the visible headcount and counts chairs, laptops, monitors, keyboards and mice, each with a box and a confidence score.',
    facts: ['YOLOv8, keeping detections above 0.35 confidence', 'Mock results are marked “Simulated detection (mock)”', 'If detection fails, the upload is rolled back'],
    tone: 'bg-paper-deep text-ink'
  },
  {
    id: 'rules',
    title: 'Apply the rules',
    body: 'Counts are compared with the reported attendance and the centre’s sanctioned equipment. A gap beyond tolerance raises an alert with a severity.',
    facts: ['Attendance mismatch: low to critical', 'Missing equipment: low to high'],
    tone: 'bg-ink text-paper'
  },
  {
    id: 'review',
    title: 'Review and record',
    body: 'An admin or monitoring officer opens the alert, looks at the photo and moves it from Pending to Under review to Resolved, with a remark.',
    facts: ['The reviewer and time are saved with each change', 'Centre managers can read alerts but not change them'],
    tone: 'bg-turmeric text-[#161b26]'
  }
];

export default function Pipeline() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-5 py-24 sm:px-8 sm:py-32" aria-label="Principle">
        <ScrollReveal
          baseOpacity={0.12}
          enableBlur
          baseRotation={2}
          blurStrength={6}
          containerClassName="!my-0"
          textClassName="font-display !text-[clamp(2.2rem,5.4vw,4.4rem)] !leading-[1.02] !font-extrabold"
        >
          An alert is a reason for review, not proof of non-compliance. Every flag arrives with the photo, the counts and
          the rule that raised it, so a person decides what happens next.
        </ScrollReveal>
      </section>

      <section id="how" className="relative pt-10" aria-labelledby="how-title">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 id="how-title" className="font-display max-w-2xl text-5xl leading-[0.95] font-extrabold sm:text-6xl">
            From a classroom photo to a recorded decision
          </h2>
          <p className="text-ink-soft mt-5 max-w-xl text-lg">
            Five steps, in order. Keep scrolling and each one settles on top of the last.
          </p>
        </div>

        <StickyCardStack
          items={STEPS}
          className="pb-[30vh]"
          cardClassName={item =>
            `${item.tone} h-[min(440px,78vh)] w-[min(92vw,820px)] rounded-[28px] border border-black/5 p-7 shadow-[0_40px_80px_-40px_rgba(13,20,36,0.55)] sm:p-11`
          }
          renderCard={(step, i) => (
            <div className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-6">
                <h3 className="font-display text-4xl leading-none font-extrabold sm:text-6xl">{step.title}</h3>
                <span className="font-display text-6xl leading-[0.8] font-black opacity-25 tabular-nums sm:text-8xl" aria-hidden="true">
                  {i + 1}
                </span>
              </div>
              <p className="mt-5 max-w-[46ch] text-base leading-relaxed opacity-85 sm:text-lg">{step.body}</p>
              <ul className="mt-auto grid gap-2 pt-6 text-sm font-medium sm:grid-cols-2 sm:text-[15px]">
                {step.facts.map(f => (
                  <li key={f} className="flex gap-2.5 border-t border-current/20 pt-2.5">
                    <span className="mt-[0.45em] size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        />
      </section>
    </>
  );
}
