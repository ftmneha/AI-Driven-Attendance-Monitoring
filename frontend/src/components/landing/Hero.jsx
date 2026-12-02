import { motion } from 'motion/react';
import BlurText from '../vendor/reactbits/BlurText';
import ShinyText from '../vendor/reactbits/ShinyText';
import StarBorder from '../vendor/reactbits/StarBorder';
import { ShimmerButton } from '../vendor/watermelon/ShimmerButton';
import { useTheme } from '../../lib/theme';
import FloorPlan from './FloorPlan';

export default function Hero() {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-24 sm:pt-32 lg:pb-32">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:gap-16">
        <div>
          <p className="border-rule mb-7 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
            <span className="bg-turmeric size-2 rounded-full" aria-hidden="true" />
            <ShinyText
              text="For government skilling centres"
              color={dark ? '#a3adc2' : '#4d566a'}
              shineColor={dark ? '#ffffff' : '#2140c8'}
              speed={3}
            />
          </p>

          <h1 className="sr-only">Count the room, not just the register.</h1>
          <div
            aria-hidden="true"
            className="font-display text-[clamp(3.4rem,7.4vw,6rem)] leading-[0.88] font-black tracking-[-0.01em]"
          >
            <BlurText text="Count the room," animateBy="words" delay={120} direction="top" className="justify-start" />
            <BlurText
              text="not just the register."
              animateBy="words"
              delay={120}
              direction="top"
              className="text-blue justify-start"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-ink-soft mt-6 max-w-[34rem] text-lg leading-relaxed">
              Skilling centres report how many trainees attended and what equipment they have. A classroom photo shows
              what is actually there. AI Attendance compares the two and puts any gap in front of a reviewer, with the
              evidence attached.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <StarBorder
                as="a"
                href="#rules"
                theme={dark ? 'dark' : 'light'}
                color={dark ? '#f0b93a' : '#2140c8'}
                backgroundColor={dark ? '#eef1f7' : '#161b26'}
                textColor={dark ? '#0d1424' : '#ffffff'}
                radius={10}
                className="text-base font-semibold"
              >
                Try the alert rules
              </StarBorder>
              <ShimmerButton href="#how">See the five steps</ShimmerButton>
            </div>
          </motion.div>
        </div>

        <FloorPlan />
      </div>
    </section>
  );
}
