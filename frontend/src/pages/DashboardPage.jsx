import { Activity, AlertOctagon, BellRing, Building2, Eye, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCentres } from '../api/centres';
import { getDashboardSummary } from '../api/dashboard';
import SeverityDoughnut from '../components/charts/SeverityDoughnut';
import StatCard from '../components/common/StatCard';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';
import { useAuth } from '../context/AuthContext';

const STATUS_STYLE = {
  compliant: { label: 'Compliant', pill: 'bg-sage/15 text-sage', dot: 'bg-sage' },
  warning: { label: 'Warning', pill: 'bg-turmeric/15 text-turmeric', dot: 'bg-turmeric' },
  flagged: { label: 'Flagged', pill: 'bg-crimson/15 text-crimson', dot: 'bg-crimson' },
};

function StatusBadge({ status }) {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.warning;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.pill}`}>
      <span className={`size-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [centres, setCentres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryData, centresData] = await Promise.all([getDashboardSummary(), getCentres()]);
      setSummary(summaryData);
      setCentres(centresData);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState label="Loading compliance dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;
  if (!summary) return <EmptyState title="No dashboard data" />;

  const scopeText =
    user?.role === 'centre_manager' && user?.centre_id
      ? `Scoped to ${user.centre_id}`
      : `Monitoring ${summary.total_centres} skilling centres`;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-ink-soft text-xs font-semibold tracking-wider uppercase">{scopeText}</p>
          <h1 className="font-display mt-1 text-4xl leading-none font-black sm:text-5xl">
            Compliance Dashboard
          </h1>
        </div>
        <Link
          to="/upload"
          className="bg-ink text-paper hover:bg-blue inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors sm:w-auto"
        >
          Upload classroom snapshot
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Centres" value={summary.total_centres} icon={Building2} tone="blue" />
        <StatCard
          label="Open Alerts"
          value={summary.open_alerts}
          icon={BellRing}
          tone={summary.open_alerts > 0 ? 'turmeric' : 'sage'}
        />
        <StatCard
          label="Critical Alerts"
          value={summary.critical_alerts}
          icon={AlertOctagon}
          tone={summary.critical_alerts > 0 ? 'crimson' : 'sage'}
          hint="Attendance gaps over 50%"
        />
        <StatCard
          label="30-Day Avg Gap"
          value={`${summary.avg_attendance_gap_pct}%`}
          icon={Activity}
          hint="Mean absolute gap across sessions"
        />
        <StatCard
          label="Latest Reported"
          value={summary.latest_reported ?? '—'}
          icon={Users}
          hint="Most recent reported attendance"
        />
        <StatCard
          label="Est. Visible Occupancy"
          value={summary.latest_detected ?? '—'}
          icon={Eye}
          tone="blue"
          hint="Latest session detected headcount"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="border-rule bg-paper-raised flex min-w-0 flex-col rounded-[24px] border p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl leading-none font-extrabold">Centre Standings</h2>
              <p className="text-ink-soft mt-1 text-sm">Click any centre to inspect session history and inventory.</p>
            </div>
            <Link to="/centres" className="text-blue text-sm font-semibold hover:underline">
              View all
            </Link>
          </div>

          {centres.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="No centres available" description="No skilling centres are assigned to this account." />
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                    <th className="pb-3 pr-4">Centre</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4 text-right">Open</th>
                    <th className="pb-3 pr-4 text-right">Reported</th>
                    <th className="pb-3 text-right">Est. Occ.</th>
                  </tr>
                </thead>
                <tbody className="divide-rule divide-y">
                  {centres.map(c => (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/centres/${c.id}`)}
                      className="hover:bg-paper-deep/60 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-ink-soft text-xs tabular-nums">
                          {c.id} · {c.city}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={c.compliance_status} />
                          {!c.has_recent_data ? (
                            <span className="bg-ink-soft/15 text-ink-soft rounded-full px-2.5 py-0.5 text-xs font-semibold">
                              No recent data
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-semibold tabular-nums">{c.open_alert_count}</td>
                      <td className="py-3.5 pr-4 text-right tabular-nums">{c.latest_reported ?? '—'}</td>
                      <td className="py-3.5 text-right font-semibold tabular-nums">{c.latest_detected ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="border-rule bg-paper-raised min-w-0 rounded-[24px] border p-5 sm:p-6">
          <h2 className="font-display text-3xl leading-none font-extrabold">Open Alerts by Severity</h2>
          <p className="text-ink-soft mt-1 mb-5 text-sm">
            Alerts awaiting review across {user?.role === 'centre_manager' ? 'your centre' : 'all centres'}.
          </p>
          <SeverityDoughnut counts={summary.open_alerts_by_severity} />
        </div>
      </div>
    </section>
  );
}
