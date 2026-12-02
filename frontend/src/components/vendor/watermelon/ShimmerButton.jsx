/**
 * ShimmerButton — ported from Watermelon UI "shimmer-button" (ui.watermelon.sh).
 * Changes: TSX -> JSX, renders an <a> when given href, colours mapped to page tokens.
 */
import { cn } from '../../../lib/cn';

export function ShimmerButton({ children, className, href, ...props }) {
  const Tag = href ? 'a' : 'button';
  return (
    <Tag
      href={href}
      className={cn(
        'group relative inline-flex items-center justify-center overflow-hidden rounded-lg px-6 py-3 font-semibold',
        'border-rule text-ink bg-paper-raised border transition-shadow duration-300 hover:shadow-lg',
        className
      )}
      {...props}
    >
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className="via-blue/25 absolute inset-0 -translate-x-full bg-linear-to-r from-transparent to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
    </Tag>
  );
}
