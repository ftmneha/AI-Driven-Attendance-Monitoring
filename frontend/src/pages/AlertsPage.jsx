import { Camera, Download, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getAlerts } from '../api/alerts';
import { getCentres } from '../api/centres';
import AlertDrawer from '../components/alerts/AlertDrawer';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';
import { downloadAlertsCsv } from '../utils/csv';

const SEV_STYLE = {
  low: 'bg-sage/15 text-sage',
  medium: 'bg-turmeric/15 text-turmeric',
  high: 'bg-kiln/15 text-kiln',
  critical: 'bg-crimson/15 text-crimson',
};

const STATUS_STYLE = {
  pending: 'bg-turmeric/15 text-turmeric',
  under_review: 'bg-blue/15 text-blue',
  resolved: 'bg-sage/15 text-sage',
};

const INITIAL_FILTERS = {
  centre_id: '',
  type: '',
  severity: '',
  status: '',
  date_from: '',
  date_to: '',
};

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AlertsPage() {
  const [centres, setCentres] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [alerts, setAlerts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getCentres().then(setCentres).catch(() => setCentres([]));
  }, []);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAlerts(filters);
      setAlerts(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load alerts.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  function setFilter(key, value) {
    setFilters(prev => ({ ...prev, [key]: value }));
  }

  function handleAlertUpdated(updated) {
    setAlerts(prev => prev.map(item => (item.id === updated.id ? updated : item)));
    setSelected(updated);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-ink-soft text-xs font-semibold tracking-wider uppercase">Review Queue</p>
          <h1 className="font-display mt-1 text-4xl leading-none font-black sm:text-5xl">Compliance Alerts</h1>
        </div>
        <button
          type="button"
          onClick={() => downloadAlertsCsv(alerts)}
          disabled={alerts.length === 0}
          className="border-rule bg-paper-raised hover:border-blue inline-flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 sm:w-auto"
        >
          <Download className="size-4" aria-hidden="true" />
          Export CSV ({alerts.length})
        </button>
      </div>

      <div className="border-rule bg-paper-raised grid min-w-0 gap-3 rounded-[24px] border p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-7">
        <div>
          <label htmlFor="f-centre" className="text-ink-soft mb-1 block text-[11px] font-semibold uppercase">Centre</label>
          <select id="f-centre" value={filters.centre_id} onChange={e => setFilter('centre_id', e.target.value)}
            className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-2 text-xs">
            <option value="">All visible</option>
            {centres.map(c => <option key={c.id} value={c.id}>{c.id}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="f-type" className="text-ink-soft mb-1 block text-[11px] font-semibold uppercase">Type</label>
          <select id="f-type" value={filters.type} onChange={e => setFilter('type', e.target.value)}
            className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-2 text-xs">
            <option value="">All types</option>
            <option value="attendance_mismatch">Attendance mismatch</option>
            <option value="missing_equipment">Missing equipment</option>
          </select>
        </div>

        <div>
          <label htmlFor="f-severity" className="text-ink-soft mb-1 block text-[11px] font-semibold uppercase">Severity</label>
          <select id="f-severity" value={filters.severity} onChange={e => setFilter('severity', e.target.value)}
            className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-2 text-xs">
            <option value="">All severities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        <div>
          <label htmlFor="f-status" className="text-ink-soft mb-1 block text-[11px] font-semibold uppercase">Status</label>
          <select id="f-status" value={filters.status} onChange={e => setFilter('status', e.target.value)}
            className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-2 text-xs">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div>
          <label htmlFor="f-from" className="text-ink-soft mb-1 block text-[11px] font-semibold uppercase">From</label>
          <input id="f-from" type="date" value={filters.date_from} onChange={e => setFilter('date_from', e.target.value)}
            className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-2 text-xs" />
        </div>

        <div>
          <label htmlFor="f-to" className="text-ink-soft mb-1 block text-[11px] font-semibold uppercase">To</label>
          <input id="f-to" type="date" value={filters.date_to} onChange={e => setFilter('date_to', e.target.value)}
            className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-2 text-xs" />
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="border-rule hover:bg-paper-deep inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading alerts…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAlerts} />
      ) : alerts.length === 0 ? (
        <EmptyState title="No alerts match these filters" description="Try clearing one or more filters above." />
      ) : (
        <div className="border-rule bg-paper-raised min-w-0 overflow-hidden rounded-[24px] border p-4 sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                  <th className="pb-3 pr-4">ID</th>
                  <th className="pb-3 pr-4">Centre</th>
                  <th className="pb-3 pr-4">Type</th>
                  <th className="pb-3 pr-4">Severity</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Evidence</th>
                  <th className="pb-3 pr-4">Description</th>
                  <th className="pb-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-rule divide-y">
                {alerts.map(a => (
                  <tr
                    key={a.id}
                    tabIndex={0}
                    onClick={() => setSelected(a)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(a);
                      }
                    }}
                    className="hover:bg-paper-deep/60 focus-visible:outline-blue cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 pr-4 font-bold tabular-nums">#{a.id}</td>
                    <td className="py-3.5 pr-4 font-semibold tabular-nums">{a.centre_id}</td>
                    <td className="py-3.5 pr-4 capitalize">{a.type.replace('_', ' ')}</td>
                    <td className="py-3.5 pr-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${SEV_STYLE[a.severity] || ''}`}>
                        {a.severity}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[a.status] || ''}`}>
                        {a.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      {a.snapshot_id ? (
                        <span className="text-blue inline-flex items-center gap-1 text-xs font-semibold">
                          <Camera className="size-3.5" aria-hidden="true" /> Photo
                        </span>
                      ) : (
                        <span className="text-ink-soft text-xs">Seeded</span>
                      )}
                    </td>
                    <td className="text-ink-soft max-w-xs truncate py-3.5 pr-4 text-xs">{a.description}</td>
                    <td className="text-ink-soft py-3.5 text-xs whitespace-nowrap tabular-nums">{fmtTime(a.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-ink-soft text-center text-xs">
        An alert is a reason for review, not proof of non-compliance.
      </p>

      <AlertDrawer alert={selected} onClose={() => setSelected(null)} onUpdated={handleAlertUpdated} />
    </section>
  );
}
