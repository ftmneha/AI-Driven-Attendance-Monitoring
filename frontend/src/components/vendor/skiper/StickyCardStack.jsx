/**
 * StickyCardStack — ported from Skiper UI "Skiper 16: Card stack scroll" (skiper-ui.com).
 * Changes: TSX -> JSX, framer-motion -> motion/react, cards render children instead of images,
 * Lenis is mounted once at the app root. Scroll/scale maths unchanged.
 * Attribution to Skiper UI is required when using the free version. Author: @gurvinder-singh02
 */
import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { cn } from '../../../lib/cn';

export function StickyCard({ i, progress, range, targetScale, className, children }) {
  const scale = useTransform(progress, range, [1, targetScale]);
  return (
    <div className="sticky top-0 flex h-screen items-center justify-center">
      <motion.div
        style={{ scale, top: `calc(-5vh + ${i * 22}px)` }}
        className={cn('relative flex origin-top flex-col overflow-hidden', className)}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function StickyCardStack({ items, renderCard, cardClassName, className }) {
  const container = useRef(null);
  const { scrollYProgress } = useScroll({ target: container, offset: ['start start', 'end end'] });

  return (
    <div ref={container} className={cn('relative', className)}>
      {items.map((item, i) => {
        const targetScale = Math.max(0.5, 1 - (items.length - i - 1) * 0.05);
        return (
          <StickyCard
            key={item.id ?? i}
            i={i}
            progress={scrollYProgress}
            range={[i * (1 / items.length), 1]}
            targetScale={targetScale}
            className={typeof cardClassName === 'function' ? cardClassName(item, i) : cardClassName}
          >
            {renderCard(item, i)}
          </StickyCard>
        );
      })}
    </div>
  );
}
