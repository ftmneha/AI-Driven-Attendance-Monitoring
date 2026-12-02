import CountUp from '../vendor/reactbits/CountUp';
import SpotlightCard from '../vendor/reactbits/SpotlightCard';
import { useTheme } from '../../lib/theme';

function Card({ className = '', children }) {
  const { theme } = useTheme();
  return (
    <SpotlightCard
      theme={theme}
      spotlightColor={theme === 'dark' ? '#7f97ff' : '#2140c8'}
      intensity={theme === 'dark' ? 0.18 : 0.5}
      style={{ '--spotlight-card-surface': 'var(--paper-raised)', '--spotlight-card-border': 'var(--rule)' }}
      className={`flex flex-col !p-7 sm:!p-8 ${className}`}
    >
      {children}
    </SpotlightCard>
  );
}

function Title({ children }) {
  return <h3 className="font-display text-3xl leading-none font-extrabold sm:text-4xl">{children}</h3>;
}

function Body({ children }) {
  return <p className="text-ink-soft mt-3 max-w-[46ch] text-[15px] leading-relaxed">{children}</p>;
}

function Fingerprint({ centre, hash, verdict, tone }) {
  return (
    <div className="border-rule flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{centre}</p>
        <p className="text-ink-soft truncate text-xs tabular-nums">sha256 {hash}</p>
      </div>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{verdict}</span>
    </div>
  );
}

export default function Safeguards() {
  return (
    <section id="safeguards" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-24 sm:px-8 sm:py-32" aria-labelledby="safe-title">
      <h2 id="safe-title" className="font-display max-w-3xl text-5xl leading-[0.95] font-extrabold sm:text-6xl">
        Evidence you can stand behind
      </h2>
      <p className="text-ink-soft mt-5 max-w-xl text-lg">
        An alert is only as good as the photo behind it, so every upload is checked before it can raise one.
      </p>

      <div className="mt-12 grid gap-4 md:grid-cols-6">
        <Card className="md:col-span-4">
          <Title>The same photo cannot be sent twice</Title>
          <Body>
            Each upload gets a SHA-256 fingerprint. Sending an identical photo to the same centre is refused, so an old
            full classroom cannot stand in for today’s session.
          </Body>
          <div className="mt-auto grid gap-2.5 pt-7 sm:grid-cols-2">
            <Fingerprint centre="DEL-01, 09:30" hash="9f2c41e8…a07d" verdict="Accepted" tone="bg-sage/15 text-sage" />
            <Fingerprint centre="DEL-01, 14:00" hash="9f2c41e8…a07d" verdict="409 Duplicate" tone="bg-crimson/15 text-crimson" />
          </div>
        </Card>

        <Card className="md:col-span-2">
          <Title>Checked by content</Title>
          <Body>Each file is opened to confirm it is a real JPEG or PNG. A renamed text file is rejected.</Body>
          <dl className="mt-auto grid grid-cols-2 gap-4 pt-7">
            <div>
              <dt className="text-ink-soft text-sm">Largest file</dt>
              <dd className="font-display text-4xl font-black whitespace-nowrap sm:text-5xl">
                <CountUp to={10} duration={1.4} />
                <span className="text-3xl"> MB</span>
              </dd>
            </div>
            <div>
              <dt className="text-ink-soft text-sm">Largest side</dt>
              <dd className="font-display text-4xl font-black whitespace-nowrap sm:text-5xl">
                <CountUp to={4000} duration={1.8} separator="," />
                <span className="text-3xl"> px</span>
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="md:col-span-2">
          <Title>Nothing left half-done</Title>
          <Body>
            If detection fails, the upload is rolled back: no records, no alert and no stray file on disk.
          </Body>
        </Card>

        <Card className="md:col-span-2">
          <Title>Scoped on the server</Title>
          <Body>
            A centre manager asking for another centre’s data, or another centre’s photo, gets a refusal from the API
            itself.
          </Body>
        </Card>

        <Card className="md:col-span-2">
          <Title>Idle sessions sign out</Title>
          <Body>After a period with no activity the dashboard signs the user out.</Body>
          <p className="font-display mt-auto pt-6 text-6xl leading-none font-black">
            <CountUp to={15} duration={1.4} />
            <span className="text-ink-soft text-3xl"> minutes</span>
          </p>
        </Card>
      </div>
    </section>
  );
}
