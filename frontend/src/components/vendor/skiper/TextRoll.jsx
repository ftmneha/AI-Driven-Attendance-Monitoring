/**
 * TextRoll — ported from Skiper UI "Skiper 58: Text roll navigation" (skiper-ui.com).
 * Changes: TSX -> JSX, framer-motion -> motion/react, lineHeight prop, no-wrap. Animation logic unchanged.
 * Attribution to Skiper UI is required when using the free version. Author: @gurvinder-singh02
 */
import { motion } from 'motion/react';
import { cn } from '../../../lib/cn';

const STAGGER = 0.035;

export function TextRoll({ children, className, center = false, lineHeight = 0.75 }) {
  const letters = children.split('');
  const delayFor = i => (center ? STAGGER * Math.abs(i - (children.length - 1) / 2) : STAGGER * i);

  return (
    <motion.span
      initial="initial"
      whileHover="hovered"
      className={cn('relative block overflow-hidden whitespace-nowrap', className)}
      style={{ lineHeight }}
      aria-label={children}
    >
      <span className="block" aria-hidden="true">
        {letters.map((l, i) => (
          <motion.span
            key={i}
            variants={{ initial: { y: 0 }, hovered: { y: '-100%' } }}
            transition={{ ease: 'easeInOut', delay: delayFor(i) }}
            className="inline-block whitespace-pre"
          >
            {l}
          </motion.span>
        ))}
      </span>
      <span className="absolute inset-0 block" aria-hidden="true">
        {letters.map((l, i) => (
          <motion.span
            key={i}
            variants={{ initial: { y: '100%' }, hovered: { y: 0 } }}
            transition={{ ease: 'easeInOut', delay: delayFor(i) }}
            className="inline-block whitespace-pre"
          >
            {l}
          </motion.span>
        ))}
      </span>
    </motion.span>
  );
}
