import NumberFlow from '@number-flow/react';
import { RotateCcw } from 'lucide-react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Scanner from '../vendor/reactbits/Scanner';
import { useTheme } from '../../lib/theme';
import { evaluateAttendance } from '../../lib/rules';

const REPORTED = 14;
const EMPTY = new Set([2, 7, 9, 13, 15]);
const LAPTOPS = [0, 4, 5, 10];
const CONF = [0.94, 0.91, 0.88, 0.93, 0.86, 0.9, 0.82, 0.95, 0.89, 0.84, 0.92];
const LAPTOP_CONF = [0.87, 0.79, 0.83, 0.81];

const seats = Array.from({ length: 16 }, (_, i) => {
  const c = i % 4;
  const r = Math.floor(i / 4);
  const x = 30 + c * 122;
  const y = 74 + r * 74;
  return { i, deskX: x, deskY: y, cx: x + 44, cy: y + 42, occupied: !EMPTY.has(i) };
});

const people = seats.filter(s => s.occupied);
const detections = [
  ...people.map((s, k) => ({ kind: 'person', x: s.cx - 21, y: s.cy - 14, w: 42, h: 30, conf: CONF[k] })),
  ...LAPTOPS.map((idx, k) => {
    const s = seats[idx];
    return { kind: 'laptop', x: s.deskX + 30, y: s.deskY - 2, w: 28, h: 18, conf: LAPTOP_CONF[k] };
  })
];

function Box({ d }) {
  const color = d.kind === 'person' ? 'var(--blue)' : 'var(--turmeric)';
  const label = `${d.kind} ${d.conf.toFixed(2).slice(1)}`;
  return (
    <motion.g
      initial={{ opacity: 0, scale: 1.35 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      style={{ transformOrigin: `${d.x + d.w / 2}px ${d.y + d.h / 2}px`, transformBox: 'view-box' }}
    >
      <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="2" fill="none" stroke={color} strokeWidth="1.6" />
      <rect x={d.x - 0.8} y={d.y - 11} width={label.length * 4.6 + 6} height="11" fill={color} />
      <text x={d.x + 2.5} y={d.y - 2.8} fontSize="8" fontWeight="600" fill="var(--paper)" fontFamily="var(--font-sans)">
        {label}
      </text>
    </motion.g>
  );
}

export default function FloorPlan() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const { theme } = useTheme();
  const [shown, setShown] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    if (reduce) {
      setShown(detections.length);
      return undefined;
    }
    setShown(0);
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= detections.length) clearInterval(id);
    }, 210);
    return () => clearInterval(id);
  }, [inView, reduce, run]);

  const peopleFound = Math.min(shown, people.length);
  const done = shown >= detections.length;
  const result = useMemo(() => evaluateAttendance(REPORTED, people.length), []);

  return (
    <figure ref={ref} className="relative">
      <div className="border-rule bg-paper-raised relative overflow-hidden rounded-[20px] border shadow-[0_30px_60px_-30px_rgba(13,20,36,0.45)]">
        <div className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-45">
          <Scanner
            color1={theme === 'dark' ? '#7f97ff' : '#2140c8'}
            color2={theme === 'dark' ? '#f0b93a' : '#b9820a'}
            color3={theme === 'dark' ? '#ffffff' : '#161b26'}
            lightMode={theme === 'light'}
            speed={0.35}
            mouseInteraction={false}
            grainIntensity={0.02}
            vignette={0.5}
          />
        </div>

        <div className="border-rule text-ink-soft relative flex items-center justify-between border-b px-4 py-2.5 text-xs font-medium">
          <span>Classroom 2, DEL-01 Delhi</span>
          <span className="tabular-nums">1280 × 960, 10:32</span>
        </div>

        <svg viewBox="0 0 520 380" className="relative block w-full" role="img" aria-label={`Top-down classroom illustration: ${people.length} trainees detected against ${REPORTED} reported.`}>
          <rect x="150" y="22" width="220" height="9" rx="2" fill="var(--rule)" />
          <text x="260" y="48" textAnchor="middle" fontSize="9" fill="var(--ink-soft)" fontFamily="var(--font-sans)">
            Whiteboard
          </text>
          {seats.map(s => (
            <g key={s.i}>
              <rect x={s.deskX} y={s.deskY} width="88" height="20" rx="3" fill="var(--paper-deep)" stroke="var(--rule)" />
              <rect x={s.cx - 14} y={s.cy + 2} width="28" height="14" rx="5" fill="none" stroke="var(--rule)" strokeWidth="1.5" />
              {s.occupied && (
                <g>
                  <ellipse cx={s.cx} cy={s.cy + 6} rx="16" ry="8" fill="var(--ink-soft)" opacity="0.45" />
                  <circle cx={s.cx} cy={s.cy - 2} r="8.5" fill="var(--ink)" opacity="0.8" />
                </g>
              )}
            </g>
          ))}
          {LAPTOPS.map(idx => {
            const s = seats[idx];
            return <rect key={idx} x={s.deskX + 33} y={s.deskY + 2} width="22" height="13" rx="1.5" fill="var(--ink-soft)" opacity="0.7" />;
          })}
          {detections.slice(0, shown).map((d, k) => (
            <Box key={`${run}-${k}`} d={d} />
          ))}
        </svg>

        <AnimatePresence>
          {done && result.raised && (
            <motion.div
              key={`stamp-${run}`}
              initial={{ opacity: 0, scale: 1.8, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: -7 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 22 }}
              className="border-turmeric text-turmeric bg-paper-raised/85 absolute top-12 right-3 rounded-md border-2 px-3 py-2 text-right backdrop-blur-sm sm:top-14 sm:right-5"
            >
              <p className="font-display text-xl leading-none font-extrabold sm:text-2xl">Review needed</p>
              <p className="mt-1 text-[11px] font-semibold sm:text-xs">
                Attendance mismatch, {result.severity} severity
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="ruled border-rule bg-paper-raised relative mt-4 w-full rounded-xl border px-5 pt-3 pb-4 shadow-xl sm:absolute sm:-bottom-10 sm:-left-8 sm:mt-0 sm:w-72 lg:-left-14">
        <p className="text-ink-soft text-xs font-medium">Attendance register, morning session</p>
        <dl className="mt-2 grid grid-cols-2 gap-3">
          <div>
            <dt className="text-ink-soft text-sm">Reported</dt>
            <dd className="font-display text-blue text-5xl leading-none font-extrabold tabular-nums">{REPORTED}</dd>
          </div>
          <div>
            <dt className="text-ink-soft text-sm">Seen in photo</dt>
            <dd className="font-display text-5xl leading-none font-extrabold tabular-nums">
              <NumberFlow value={peopleFound} />
            </dd>
          </div>
        </dl>
        <p className="text-ink-soft mt-2 h-5 text-sm tabular-nums">
          {done ? `Gap of ${result.diff}, which is ${result.gapPct.toFixed(1)}% of reported` : 'Counting people…'}
        </p>
      </div>

      <figcaption className="text-ink-soft mt-4 flex items-start justify-between gap-4 text-xs sm:mt-14 sm:pl-72 lg:pl-60">
        <span>Illustration. The YOLOv8 detector draws boxes like these; the mock detector returns counts only.</span>
        <button
          type="button"
          onClick={() => setRun(r => r + 1)}
          disabled={!done}
          className="hover:text-ink inline-flex shrink-0 items-center gap-1.5 font-semibold transition-colors disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Scan again
        </button>
      </figcaption>
    </figure>
  );
}
