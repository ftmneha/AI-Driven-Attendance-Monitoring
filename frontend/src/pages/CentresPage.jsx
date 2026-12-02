import { ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCentres } from '../api/centres';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';

const STATUS_STYLE = {
  compliant: { label: 'Compliant', pill: 'bg-sage/15 text-sage', dot: 'bg-sage' },
  warning: { label: 'Warning', pill: 'bg-turmeric/15 text-turmeric', dot: 'bg-turmeric' },
  flagged: { label: 'Flagged', pill: 'bg-crimson/15 text-crimson', dot: 'bg-crimson' },
};

export default function CentresPage() {
  const navigate = useNavigate();
  const [centres, setCentres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCentres = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCentres();
      setCentres(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load skilling centres.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCentres();
  }, [loadCentres]);

  if (loading) return <LoadingState label="Loading skilling centres…" />;
  if (error) return <ErrorState message={error} onRetry={loadCentres} />;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-ink-soft text-xs font-semibold tracking-wider uppercase">Centre Directory</p>
          <h1 className="font-display mt-1 text-4xl leading-none font-black sm:text-5xl">
            Skilling Centres
          </h1>
        </div>
        <span className="border-rule bg-paper-raised rounded-full border px-4 py-1.5 text-sm font-semibold tabular-nums">
          {centres.length} {centres.length === 1 ? 'centre' : 'centres'}
        </span>
      </div>

      {centres.length === 0 ? (
        <EmptyState title="No centres found" description="No training centres are visible for this account." />
      ) : (
        <div className="border-rule bg-paper-raised min-w-0 overflow-hidden rounded-[24px] border p-4 sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                  <th className="pb-3 pr-4">ID</th>
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">City / State</th>
                  <th className="pb-3 pr-4 text-right">Capacity</th>
                  <th className="pb-3 pr-4">Compliance Status</th>
                  <th className="pb-3 pr-4 text-right">Open Alerts</th>
                  <th className="pb-3 pr-4 text-right">Latest Gap</th>
                  <th className="pb-3 pr-4 text-right">Reported</th>
                  <th className="pb-3 pr-2 text-right">Est. Visible Occ.</th>
                  <th className="pb-3" aria-label="Details" />
                </tr>
              </thead>
              <tbody className="divide-rule divide-y">
                {centres.map(c => {
                  const st = STATUS_STYLE[c.compliance_status] || STATUS_STYLE.warning;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/centres/${c.id}`)}
                      className="hover:bg-paper-deep/60 cursor-pointer transition-colors"
                    >
                      <td className="py-4 pr-4 font-bold tabular-nums">{c.id}</td>
                      <td className="py-4 pr-4 font-semibold">{c.name}</td>
                      <td className="text-ink-soft py-4 pr-4">
                        {c.city}, {c.state}
                      </td>
                      <td className="py-4 pr-4 text-right tabular-nums">{c.capacity}</td>
                      <td className="py-4 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${st.pill}`}>
                            <span className={`size-1.5 rounded-full ${st.dot}`} aria-hidden="true" />
                            {st.label}
                          </span>
                          {!c.has_recent_data ? (
                            <span className="bg-ink-soft/15 text-ink-soft rounded-full px-2.5 py-0.5 text-xs font-semibold">
                              No recent data
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-4 pr-4 text-right font-semibold tabular-nums">{c.open_alert_count}</td>
                      <td className="py-4 pr-4 text-right tabular-nums">
                        {c.latest_gap_percent !== null && c.latest_gap_percent !== undefined ? `${c.latest_gap_percent}%` : '—'}
                      </td>
                      <td className="py-4 pr-4 text-right tabular-nums">{c.latest_reported ?? '—'}</td>
                      <td className="py-4 pr-2 text-right font-semibold tabular-nums">{c.latest_detected ?? '—'}</td>
                      <td className="text-ink-soft py-4 text-right">
                        <ChevronRight className="inline-block size-4" aria-hidden="true" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
