const TONE_VALUE_CLASS = {
  default: 'text-ink',
  blue: 'text-blue',
  sage: 'text-sage',
  turmeric: 'text-turmeric',
  kiln: 'text-kiln',
  crimson: 'text-crimson',
};

export default function StatCard({ label, value, hint = '', tone = 'default', icon: Icon = null }) {
  const valueColor = TONE_VALUE_CLASS[tone] || TONE_VALUE_CLASS.default;

  return (
    <div className="border-rule bg-paper-raised flex flex-col justify-between rounded-[24px] border p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-ink-soft text-xs font-semibold tracking-wider uppercase">{label}</p>
        {Icon ? (
          <span className="border-rule bg-paper-deep text-ink-soft grid size-8 shrink-0 place-items-center rounded-xl border">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>

      <p className={`font-display mt-3 text-4xl leading-none font-black tabular-nums sm:text-5xl ${valueColor}`}>
        {value}
      </p>

      {hint ? <p className="text-ink-soft mt-2.5 text-xs">{hint}</p> : null}
    </div>
  );
}
