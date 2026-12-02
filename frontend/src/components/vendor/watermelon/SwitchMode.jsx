/**
 * SwitchMode — ported from Watermelon UI "switch-mode" (ui.watermelon.sh).
 * Changes: TSX -> JSX, next-themes -> local useTheme with the same API, react-icons -> lucide-react,
 * default size reduced for a nav bar, accessible label added. Spring settings unchanged.
 */
import { Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from '../../../lib/theme';

export function SwitchMode({
  width = 68,
  height = 34,
  darkColor = '#0D1424',
  lightColor = '#FFFFFF',
  knobDarkColor = '#1E2940',
  knobLightColor = '#E7EBF2',
  borderDarkColor = '#34405A',
  borderLightColor = '#CBD3E0'
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const iconSize = height * 0.45;

  return (
    <motion.button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative flex shrink-0 items-center rounded-full border-2 transition-colors"
      style={{ width, height, borderColor: isDark ? borderDarkColor : borderLightColor }}
    >
      <motion.div
        className="absolute inset-0 rounded-full"
        animate={{ backgroundColor: isDark ? darkColor : lightColor }}
        transition={{ duration: 0.4 }}
      />
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="absolute z-30 rounded-full border-2"
        style={{
          width: height,
          height,
          right: isDark ? -2 : undefined,
          left: isDark ? undefined : -2,
          backgroundColor: isDark ? knobDarkColor : knobLightColor,
          borderColor: isDark ? borderDarkColor : borderLightColor
        }}
      />
      <motion.div
        className="relative z-30 flex items-center justify-center"
        style={{ width: height, height }}
        animate={{ rotate: isDark ? 45 : 0 }}
        transition={{ stiffness: 20 }}
      >
        <Sun size={iconSize} color={isDark ? '#7C879C' : '#4A5368'} fill={isDark ? 'none' : '#4A5368'} />
      </motion.div>
      <motion.div
        className="relative z-30 flex items-center justify-center"
        style={{ width: height, height }}
        animate={{ rotate: isDark ? 0 : 15 }}
        transition={{ stiffness: 20, damping: 14 }}
      >
        <Moon size={iconSize} color={isDark ? '#F2F5FB' : '#9AA3B5'} fill={isDark ? '#F2F5FB' : 'none'} />
      </motion.div>
    </motion.button>
  );
}
