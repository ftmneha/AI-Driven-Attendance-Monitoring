import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { useMemo } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { useTheme } from '../../lib/theme';

ChartJS.register(ArcElement, Tooltip, Legend);

const SEVERITY_ORDER = [
  { key: 'low', label: 'Low', cssVar: '--sage', badgeClass: 'bg-sage/15 text-sage', dotClass: 'bg-sage' },
  { key: 'medium', label: 'Medium', cssVar: '--turmeric', badgeClass: 'bg-turmeric/15 text-turmeric', dotClass: 'bg-turmeric' },
  { key: 'high', label: 'High', cssVar: '--kiln', badgeClass: 'bg-kiln/15 text-kiln', dotClass: 'bg-kiln' },
  { key: 'critical', label: 'Critical', cssVar: '--crimson', badgeClass: 'bg-crimson/15 text-crimson', dotClass: 'bg-crimson' },
];

export default function SeverityDoughnut({ counts = {} }) {
  const { theme } = useTheme();

  const { data, options, total } = useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    const readVar = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;

    const colors = SEVERITY_ORDER.map(s => readVar(s.cssVar, '#888'));
    const textColor = readVar('--ink', theme === 'dark' ? '#eef1f7' : '#161b26');
    const borderColor = readVar('--paper-raised', theme === 'dark' ? '#18223a' : '#ffffff');

    const values = SEVERITY_ORDER.map(s => Number(counts[s.key] || 0));
    const sum = values.reduce((acc, v) => acc + v, 0);

    return {
      total: sum,
      data: {
        labels: SEVERITY_ORDER.map(s => s.label),
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderColor,
            borderWidth: 3,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: textColor,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 16,
              font: { family: "'Hanken Grotesk', sans-serif", size: 12, weight: '600' },
            },
          },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.label}: ${ctx.parsed}`,
            },
          },
        },
      },
    };
  }, [counts, theme]);

  if (total === 0) {
    return (
      <div className="border-rule bg-paper flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center">
        <span className="bg-sage/15 text-sage rounded-full px-3 py-1 text-xs font-semibold">All clear</span>
        <p className="text-ink-soft mt-2 text-sm">No open alerts across visible centres.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative h-64">
        <Doughnut data={data} options={options} />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-9">
          <span className="font-display text-4xl leading-none font-black tabular-nums">{total}</span>
          <span className="text-ink-soft mt-1 text-[11px] font-semibold tracking-wider uppercase">Open</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SEVERITY_ORDER.map(s => (
          <div key={s.key} className="border-rule bg-paper flex items-center justify-between rounded-xl border px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs font-medium">
              <span className={`size-2 rounded-full ${s.dotClass}`} aria-hidden="true" />
              {s.label}
            </span>
            <span className="text-sm font-bold tabular-nums">{counts[s.key] ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
