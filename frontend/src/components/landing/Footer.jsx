import LogoLoop from '../vendor/reactbits/LogoLoop';
import Magnet from '../vendor/reactbits/Magnet';
import { Mark } from './Nav';

// MASTER_PLAN v2.0 stack, shown as type rather than borrowed logos.
const STACK = [
  'React',
  'Vite',
  'Bootstrap',
  'Chart.js',
  'FastAPI',
  'SQLAlchemy',
  'SQLite',
  'Pillow',
  'PyJWT',
  'bcrypt',
  'YOLOv8',
  'pytest'
].map(name => ({
  title: name,
  node: <span className="font-display text-ink-soft hover:text-ink text-3xl font-extrabold whitespace-nowrap transition-colors sm:text-4xl">{name}</span>
}));

export default function Footer() {
  return (
    <footer className="relative">
      <div className="border-rule border-y py-8" aria-label="Built with">
        <LogoLoop logos={STACK} speed={60} gap={56} logoHeight={40} pauseOnHover fadeOut ariaLabel="Technologies used" />
      </div>

      <div className="mx-auto max-w-7xl px-5 py-24 text-center sm:px-8 sm:py-36">
        <h2 className="font-display mx-auto max-w-4xl text-[clamp(3rem,8vw,7rem)] leading-[0.88] font-black">
          Every flag waits for a person to decide
        </h2>
        <p className="text-ink-soft mx-auto mt-6 max-w-lg text-lg">
          Sign in as an admin, monitoring officer or centre manager to see the dashboard for your role.
        </p>
        <div className="mt-12 flex justify-center">
          <Magnet padding={120} magnetStrength={3}>
            <a
              href="/login"
              className="bg-blue text-paper hover:bg-ink inline-flex items-center rounded-full px-10 py-5 text-lg font-semibold shadow-[0_20px_40px_-16px_var(--blue)] transition-colors"
            >
              Sign in to the dashboard
            </a>
          </Magnet>
        </div>
      </div>

      <div className="border-rule text-ink-soft mx-auto flex max-w-7xl flex-col gap-4 border-t px-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="flex items-center gap-2">
          <Mark className="size-5" />
          AI-driven attendance and infrastructure compliance monitoring
        </p>
        <p>
          Motion components from{' '}
          <a className="text-ink underline-offset-4 hover:underline" href="https://reactbits.dev" target="_blank" rel="noreferrer">
            React Bits
          </a>
          ,{' '}
          <a className="text-ink underline-offset-4 hover:underline" href="https://skiper-ui.com" target="_blank" rel="noreferrer">
            Skiper UI
          </a>{' '}
          and{' '}
          <a className="text-ink underline-offset-4 hover:underline" href="https://ui.watermelon.sh" target="_blank" rel="noreferrer">
            Watermelon UI
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
