import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useState } from 'react';
import { TextRoll } from '../vendor/skiper/TextRoll';
import { SwitchMode } from '../vendor/watermelon/SwitchMode';

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#rules', label: 'Alert rules' },
  { href: '#roles', label: 'Roles' },
  { href: '#safeguards', label: 'Safeguards' }
];

export function Mark({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="3" y="3" width="26" height="26" rx="3" fill="none" stroke="var(--blue)" strokeWidth="3" />
      <path d="M3 10h4M25 10h4M3 22h4M25 22h4" stroke="var(--blue)" strokeWidth="3" />
      <circle cx="16" cy="16" r="5" fill="var(--turmeric)" />
    </svg>
  );
}

export default function Nav() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, 'change', y => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 400);
    setScrolled(y > 24);
  });

  return (
    <motion.header
      animate={{ y: hidden ? '-110%' : '0%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300 ${
        scrolled ? 'border-rule bg-paper/80 border-b backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5 sm:px-8" aria-label="Main">
        <a href="#top" className="flex items-center gap-2.5">
          <Mark />
          <span className="font-display text-2xl font-extrabold tracking-tight">AI Attendance</span>
        </a>

        <ul className="ml-auto hidden items-center gap-7 lg:flex">
          {LINKS.map(link => (
            <li key={link.href}>
              <a href={link.href} className="text-ink-soft hover:text-ink block py-2 text-[15px] font-medium transition-colors">
                <TextRoll lineHeight={1.2}>{link.label}</TextRoll>
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-3 lg:ml-2">
          <SwitchMode />
          <a
            href="/login"
            className="bg-ink text-paper hover:bg-blue rounded-full px-4 py-2 text-sm font-semibold transition-colors"
          >
            Sign in
          </a>
        </div>
      </nav>
    </motion.header>
  );
}
