/**
 * ScrollProgress — ported from Skiper UI "Skiper 89: Scroll progress 001" (skiper-ui.com).
 * Changes: TSX -> JSX, demo content removed, colours mapped to the page tokens. Logic unchanged.
 * Attribution to Skiper UI is required when using the free version. Author: @gurvinder-singh02
 */
import NumberFlow from '@number-flow/react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { useState } from 'react';

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const [percent, setPercent] = useState(0);
  const clamped = useTransform(scrollYProgress, v => Math.min(Math.max(v, 0), 1));
  const asPercent = useTransform(clamped, v => Math.round(v * 100));
  useMotionValueEvent(asPercent, 'change', setPercent);

  const r = 18;
  const circumference = 2 * Math.PI * r;

  return (
    <motion.div
      drag
      dragMomentum={false}
      className="group fixed bottom-4 right-4 z-40 cursor-grab active:cursor-grabbing"
      aria-label={`Page read ${percent}%`}
      role="img"
    >
      <NumberFlow
        value={percent}
        suffix="%"
        className="text-ink-soft absolute top-1 flex h-8 -translate-y-full items-center justify-center px-2 text-xs font-medium tabular-nums opacity-0 transition-opacity group-hover:opacity-100"
      />
      <div className="border-rule bg-paper/70 text-ink flex size-12 items-center justify-center rounded-2xl border backdrop-blur">
        <svg className="size-10" viewBox="0 0 48 48" role="presentation">
          <circle cx="24" cy="24" r={r} stroke="currentColor" strokeWidth="3" className="opacity-20" fill="none" />
          <motion.circle
            cx="24"
            cy="24"
            r={r}
            stroke="currentColor"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference}`}
            style={{ pathLength: clamped, rotate: -90, transformOrigin: '50% 50%' }}
            className="text-blue"
          />
        </svg>
      </div>
    </motion.div>
  );
}
