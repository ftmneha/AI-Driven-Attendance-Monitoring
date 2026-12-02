import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { useTheme } from '../../lib/theme';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

function formatSessionLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function AttendanceChart({ rows = [] }) {
  const { theme } = useTheme();

  const { data, options } = useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    const readVar = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;

    const blue = readVar('--blue', '#2140c8');
    const turmeric = readVar('--turmeric', '#b9820a');
    const ink = readVar('--ink', theme === 'dark' ? '#eef1f7' : '#161b26');
    const inkSoft = readVar('--ink-soft', '#6b7280');
    const rule = readVar('--rule', '#cbd3e0');

    return {
      data: {
        labels: rows.map(r => formatSessionLabel(r.session_time)),
        datasets: [
          {
            label: 'Reported attendance',
            data: rows.map(r => r.reported_count),
            borderColor: blue,
            backgroundColor: blue,
            tension: 0.25,
            pointRadius: 3,
            pointHoverRadius: 5,
          },
          {
            label: 'Est. visible occupancy',
            data: rows.map(r => r.detected_count),
            borderColor: turmeric,
            backgroundColor: turmeric,
            tension: 0.25,
            pointRadius: 3,
            pointHoverRadius: 5,
            spanGaps: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: ink,
              usePointStyle: true,
              pointStyle: 'circle',
              font: { family: "'Hanken Grotesk', sans-serif", size: 12, weight: '600' },
            },
          },
        },
        scales: {
          x: {
            ticks: { color: inkSoft, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 },
            grid: { color: rule },
          },
          y: {
            beginAtZero: true,
            ticks: { color: inkSoft, precision: 0 },
            grid: { color: rule },
          },
        },
      },
    };
  }, [rows, theme]);

  if (rows.length === 0) {
    return (
      <div className="border-rule bg-paper flex h-64 items-center justify-center rounded-2xl border border-dashed text-sm text-ink-soft">
        No attendance sessions in the selected range.
      </div>
    );
  }

  return (
    <div className="h-72">
      <Line data={data} options={options} />
    </div>
  );
}
