import { motion } from 'motion/react';
import { useState } from 'react';
import { TextRoll } from '../vendor/skiper/TextRoll';

const CENTRES = [
  { id: 'DEL-01', city: 'Delhi' },
  { id: 'MUM-02', city: 'Mumbai' },
  { id: 'BLR-03', city: 'Bengaluru' },
  { id: 'HYD-04', city: 'Hyderabad' }
];

const STATUSES = [
  { id: 'compliant', label: 'Compliant', rule: 'No open alerts, or every alert has been resolved.', dot: 'bg-sage' },
  { id: 'warning', label: 'Warning', rule: 'Open alerts exist, and all of them are low or medium.', dot: 'bg-turmeric' },
  { id: 'flagged', label: 'Flagged', rule: 'At least one open alert is high or critical.', dot: 'bg-crimson' },
  { id: 'stale', label: 'No recent data', rule: 'No detection in the last 14 days. Shown next to the status as a badge.', dot: 'bg-ink-soft' }
];

export default function Centres() {
  const [focus, setFocus] = useState(null);

  return (
    <section className="bg-ink text-paper overflow-hidden py-24 sm:py-32" aria-labelledby="centres-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
          <h2 id="centres-title" className="font-display text-5xl leading-[0.95] font-extrabold sm:text-6xl">
            Four centres, one glance at their standing
          </h2>
          <p className="text-paper/70 max-w-lg text-lg">
            The demo runs on four virtual centres with 30 days of history. Each centre’s status is worked out from its
            open alerts every time you look, never typed in by hand.
          </p>
        </div>

        <ul className="border-paper/15 mt-14 grid border-t sm:grid-cols-2 lg:grid-cols-4">
          {CENTRES.map(c => (
            <li key={c.id} className="border-paper/15 border-b py-8 sm:odd:border-r sm:odd:pr-6 sm:even:pl-6 lg:border-r lg:px-6 lg:first:pl-0 lg:last:border-r-0">
              <TextRoll className="font-display text-[clamp(3.25rem,6vw,4.75rem)] font-black" lineHeight={1}>
                {c.id}
              </TextRoll>
              <p className="text-paper/60 mt-3 text-lg">{c.city}</p>
            </li>
          ))}
        </ul>

        <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onMouseLeave={() => setFocus(null)}>
          {STATUSES.map(s => (
            <motion.li
              key={s.id}
              onMouseEnter={() => setFocus(s.id)}
              animate={{ opacity: focus && focus !== s.id ? 0.45 : 1, y: focus === s.id ? -4 : 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              className="border-paper/15 rounded-2xl border p-5"
            >
              <p className="flex items-center gap-2.5 text-base font-semibold">
                <span className={`size-2.5 rounded-full ${s.dot}`} aria-hidden="true" />
                {s.label}
              </p>
              <p className="text-paper/65 mt-2 text-sm leading-relaxed">{s.rule}</p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
