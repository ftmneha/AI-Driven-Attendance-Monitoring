/**
 * ContinuousTabs — ported from Watermelon UI "continuous-tabs" (ui.watermelon.sh).
 * Changes: TSX -> JSX, controlled `value`, unique `layoutId` per instance, colours mapped to page tokens,
 * aria tab roles and optional short mobile labels added. Spring settings unchanged.
 */
import { LayoutGroup, motion } from 'motion/react';

export function ContinuousTabs({ id, tabs, value, onChange, label }) {
  return (
    <LayoutGroup id={id}>
      <div
        role="tablist"
        aria-label={label}
        className="border-rule from-paper to-paper-deep relative inline-flex items-center gap-0.5 rounded-full border bg-linear-to-b p-1 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.6),0_4px_12px_rgba(0,0,0,0.03)] sm:gap-1 sm:p-1.5 dark:shadow-[inset_0_-2px_4px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.05),0_10px_20px_rgba(0,0,0,0.4)]"
      >
        {tabs.map(tab => {
          const active = value === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className="relative rounded-full px-4 py-2 outline-none sm:px-5 sm:py-2.5"
            >
              {active && (
                <motion.div
                  layoutId={`${id}-pill`}
                  transition={{ type: 'spring', stiffness: 380, damping: 30, mass: 0.9 }}
                  className="bg-ink absolute inset-0 rounded-full shadow-xs"
                />
              )}
              <motion.span
                layout="position"
                className={`relative z-10 text-sm font-semibold transition-colors duration-200 sm:text-base ${
                  active ? 'text-paper' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {tab.short ? (
                  <>
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </>
                ) : (
                  tab.label
                )}
              </motion.span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
