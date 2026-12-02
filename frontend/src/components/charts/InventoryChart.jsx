import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { useTheme } from '../../lib/theme';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function InventoryChart({ items = [] }) {
  const { theme } = useTheme();
  const allUnknown = items.length > 0 && items.every(i => i.status === 'unknown');

  const { data, options } = useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    const readVar = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;

    const blue = readVar('--blue', '#2140c8');
    const sage = readVar('--sage', '#2f7a59');
    const crimson = readVar('--crimson', '#a8133b');
    const ink = readVar('--ink', theme === 'dark' ? '#eef1f7' : '#161b26');
    const inkSoft = readVar('--ink-soft', '#6b7280');
    const rule = readVar('--rule', '#cbd3e0');

    return {
      data: {
        labels: items.map(i => i.item.charAt(0).toUpperCase() + i.item.slice(1)),
        datasets: [
          {
            label: 'Sanctioned',
            data: items.map(i => i.sanctioned_qty),
            backgroundColor: blue,
            borderRadius: 6,
          },
          {
            label: 'Detected',
            data: items.map(i => i.detected_qty ?? 0),
            backgroundColor: items.map(i => (i.status === 'short' ? crimson : sage)),
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: ink,
              usePointStyle: true,
              pointStyle: 'rectRounded',
              font: { family: "'Hanken Grotesk', sans-serif", size: 12, weight: '600' },
            },
          },
        },
        scales: {
          x: { ticks: { color: inkSoft }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: inkSoft, precision: 0 }, grid: { color: rule } },
        },
      },
    };
  }, [items, theme]);

  if (items.length === 0) {
    return (
      <div className="border-rule bg-paper flex h-64 items-center justify-center rounded-2xl border border-dashed text-sm text-ink-soft">
        No sanctioned inventory configured for this centre.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {allUnknown ? (
        <p className="bg-ink-soft/15 text-ink-soft rounded-xl px-3.5 py-2 text-xs font-medium">
          No detection results exist yet — detected inventory quantities are unknown.
        </p>
      ) : null}
      <div className="h-64">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}
