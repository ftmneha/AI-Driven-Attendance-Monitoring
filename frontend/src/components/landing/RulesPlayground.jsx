import NumberFlow from '@number-flow/react';
import { Minus, Plus } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useState } from 'react';
import { ContinuousTabs } from '../vendor/watermelon/ContinuousTabs';
import { ATTENDANCE_BANDS, EQUIPMENT_BANDS, evaluateAttendance, evaluateEquipment } from '../../lib/rules';

const SEVERITY_TEXT = {
  low: 'text-sage',
  medium: 'text-turmeric',
  high: 'text-kiln',
  critical: 'text-crimson'
};
const SEVERITY_BG = {
  low: 'bg-sage',
  medium: 'bg-turmeric',
  high: 'bg-kiln',
  critical: 'bg-crimson'
};

function BandStrip({ id, bands, active }) {
  return (
    <LayoutGroup id={id}>
      <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${bands.length}, minmax(0, 1fr))` }}>
        {bands.map(b => {
          const on = b.id === active;
          return (
            <li key={b.id} className="relative">
              <div className={`h-2 rounded-full ${SEVERITY_BG[b.id]} transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-25'}`} />
              {on && (
                <motion.div
                  layoutId="band-marker"
                  className="border-ink absolute -top-1.5 left-1/2 size-5 -translate-x-1/2 rounded-full border-[3px] bg-transparent"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <p className={`mt-3 text-sm font-semibold ${on ? SEVERITY_TEXT[b.id] : 'text-ink-soft'}`}>{b.label}</p>
              <p className="text-ink-soft text-xs leading-snug">{b.range}</p>
            </li>
          );
        })}
      </ol>
    </LayoutGroup>
  );
}

function Verdict({ raised, severity, title, detail }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={raised ? severity : 'none'}
        initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
        transition={{ duration: 0.25 }}
        aria-live="polite"
      >
        <p className={`font-display text-4xl leading-none font-extrabold sm:text-5xl ${raised ? SEVERITY_TEXT[severity] : 'text-sage'}`}>
          {raised ? `${title}, ${severity}` : 'No alert raised'}
        </p>
        <p className="text-ink-soft mt-2 text-sm">{detail}</p>
      </motion.div>
    </AnimatePresence>
  );
}

function Slider({ id, label, value, onChange, max = 60 }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-ink-soft text-sm font-medium">
          {label}
        </label>
        <NumberFlow value={value} className="font-display text-4xl font-extrabold tabular-nums" />
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="accent-blue mt-2 h-2 w-full cursor-pointer"
      />
    </div>
  );
}

function AttendancePanel() {
  const [reported, setReported] = useState(14);
  const [detected, setDetected] = useState(11);
  const r = evaluateAttendance(reported, detected);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
      <div className="grid content-start gap-7">
        <Slider id="reported" label="Reported attendance" value={reported} onChange={setReported} />
        <Slider id="detected" label="Seen in the photo" value={detected} onChange={setDetected} />
        <p className="text-ink-soft border-rule border-t pt-4 text-sm leading-relaxed">
          An alert is raised when the difference is more than{' '}
          <strong className="text-ink tabular-nums">{r.trigger.toFixed(1)}</strong>: the larger of 1 person or 10% of
          the reported figure.
        </p>
      </div>

      <div className="grid content-start gap-8">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div>
            <p className="text-ink-soft text-sm">Difference</p>
            <NumberFlow value={r.diff} className="font-display text-6xl font-black tabular-nums" />
          </div>
          <div>
            <p className="text-ink-soft text-sm">Gap as % of reported</p>
            <NumberFlow
              value={r.gapPct}
              format={{ maximumFractionDigits: 1 }}
              suffix="%"
              className="font-display text-6xl font-black tabular-nums"
            />
          </div>
        </div>
        <Verdict
          raised={r.raised}
          severity={r.severity}
          title="Attendance mismatch"
          detail={
            r.raised
              ? `Reported ${reported}, seen ${detected}. This goes to a reviewer with the photo.`
              : 'The difference is within tolerance, so nothing is flagged.'
          }
        />
        <BandStrip id="attendance-bands" bands={ATTENDANCE_BANDS} active={r.severity} />
      </div>
    </div>
  );
}

const START_ITEMS = [
  { item: 'Chairs', sanctioned: 20, detected: 20 },
  { item: 'Laptops', sanctioned: 15, detected: 13 },
  { item: 'Monitors', sanctioned: 15, detected: 15 },
  { item: 'Keyboards', sanctioned: 15, detected: 14 },
  { item: 'Mice', sanctioned: 15, detected: 15 }
];

function EquipmentPanel() {
  const [items, setItems] = useState(START_ITEMS);
  const r = evaluateEquipment(items);
  const bump = (idx, delta) =>
    setItems(list =>
      list.map((it, i) => (i === idx ? { ...it, detected: Math.min(it.sanctioned + 5, Math.max(0, it.detected + delta)) } : it))
    );

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
      <table className="w-full text-left">
        <caption className="sr-only">Sanctioned and detected equipment</caption>
        <thead>
          <tr className="text-ink-soft border-rule border-b text-sm">
            <th className="pb-2 font-medium">Item</th>
            <th className="pb-2 text-right font-medium">Sanctioned</th>
            <th className="pb-2 text-right font-medium">Seen in photo</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, idx) => {
            const short = Math.max(0, it.sanctioned - it.detected);
            return (
              <tr key={it.item} className="border-rule border-b last:border-0">
                <th scope="row" className="py-2.5 font-semibold">
                  {it.item}
                  {short > 0 && <span className="text-kiln ml-2 text-xs font-semibold">{short} short</span>}
                </th>
                <td className="text-ink-soft py-2.5 text-right tabular-nums">{it.sanctioned}</td>
                <td className="py-2.5">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => bump(idx, -1)}
                      aria-label={`One fewer ${it.item.toLowerCase()}`}
                      className="border-rule hover:bg-paper-deep grid size-7 place-items-center rounded-md border transition-colors active:scale-90"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <NumberFlow value={it.detected} className="w-8 text-center font-semibold tabular-nums" />
                    <button
                      type="button"
                      onClick={() => bump(idx, 1)}
                      aria-label={`One more ${it.item.toLowerCase()}`}
                      className="border-rule hover:bg-paper-deep grid size-7 place-items-center rounded-md border transition-colors active:scale-90"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="grid content-start gap-8">
        <div>
          <p className="text-ink-soft text-sm">Total shortfall</p>
          <NumberFlow value={r.total} suffix={r.total === 1 ? ' unit' : ' units'} className="font-display text-6xl font-black tabular-nums" />
        </div>
        <Verdict
          raised={r.raised}
          severity={r.severity}
          title="Missing equipment"
          detail={
            r.raised
              ? `One alert covers every missing item: ${r.missing.map(m => `${m.short} ${m.item.toLowerCase()}`).join(', ')}.`
              : 'Everything sanctioned is accounted for. Extra items never raise an alert.'
          }
        />
        <BandStrip id="equipment-bands" bands={EQUIPMENT_BANDS} active={r.severity} />
      </div>
    </div>
  );
}

const TABS = [
  { id: 'attendance', label: 'Attendance' },
  { id: 'equipment', label: 'Equipment' }
];

export default function RulesPlayground() {
  const [tab, setTab] = useState('attendance');

  return (
    <section id="rules" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32" aria-labelledby="rules-title">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 id="rules-title" className="font-display max-w-2xl text-5xl leading-[0.95] font-extrabold sm:text-6xl">
            See how an alert gets its severity
          </h2>
          <p className="text-ink-soft mt-5 max-w-xl text-lg">
            Move the numbers. These are the same thresholds the system applies to every upload.
          </p>
        </div>
        <ContinuousTabs id="rules-tabs" label="Rule type" tabs={TABS} value={tab} onChange={setTab} />
      </div>

      <div className="border-rule bg-paper-raised mt-12 rounded-[24px] border p-6 sm:p-10" role="tabpanel" aria-label={tab}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: tab === 'attendance' ? -24 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: tab === 'attendance' ? 24 : -24 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === 'attendance' ? <AttendancePanel /> : <EquipmentPanel />}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
