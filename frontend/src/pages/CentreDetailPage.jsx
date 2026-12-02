import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAttendance, getCentre, getDetections, getInventory } from '../api/centres';
import client from '../api/client';
import AttendanceChart from '../components/charts/AttendanceChart';
import InventoryChart from '../components/charts/InventoryChart';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';

const STATUS_STYLE = {
  compliant: { label: 'Compliant', pill: 'bg-sage/15 text-sage', dot: 'bg-sage' },
  warning: { label: 'Warning', pill: 'bg-turmeric/15 text-turmeric', dot: 'bg-turmeric' },
  flagged: { label: 'Flagged', pill: 'bg-crimson/15 text-crimson', dot: 'bg-crimson' },
};

const INV_BADGE = { short: 'bg-crimson/15 text-crimson', ok: 'bg-sage/15 text-sage', unknown: 'bg-ink-soft/15 text-ink-soft' };
const fmtTime = iso => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

export default function CentreDetailPage() {
  const { id } = useParams();
  const [centre, setCentre] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [detections, setDetections] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [alertsReady, setAlertsReady] = useState(true);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cData, attData, invData, detData] = await Promise.all([
        getCentre(id), getAttendance(id), getInventory(id), getDetections(id),
      ]);
      setCentre(cData);
      setAttendance(attData);
      setInventory(invData);
      setDetections(detData);
      try {
        const res = await client.get('/alerts', { params: { centre_id: id } });
        setAlerts(res.data);
        setAlertsReady(true);
      } catch (alertErr) {
        if (alertErr.response?.status === 404) setAlertsReady(false);
      }
    } catch (err) {
      setError(err.response?.data?.detail || `Unable to load centre ${id}.`);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function applyDateFilter(e) {
    e.preventDefault();
    try {
      setAttendance(await getAttendance(id, fromDate, toDate));
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to filter attendance sessions.');
    }
  }

  async function resetDateFilter() {
    setFromDate('');
    setToDate('');
    setAttendance(await getAttendance(id, '', ''));
  }

  if (loading) return <LoadingState label={`Loading centre ${id}…`} />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/centres" className="text-ink-soft hover:text-ink inline-flex items-center gap-1.5 text-sm font-semibold">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to centres
        </Link>
        <ErrorState title={`Cannot open ${id}`} message={error} onRetry={loadAll} />
      </div>
    );
  }
  if (!centre) return <EmptyState title="Centre not found" />;

  const st = STATUS_STYLE[centre.compliance_status] || STATUS_STYLE.warning;

  return (
    <section className="space-y-6">
      <div className="border-rule bg-paper-raised rounded-[24px] border p-5 sm:p-8">
        <Link to="/centres" className="text-ink-soft hover:text-ink inline-flex items-center gap-1.5 text-xs font-semibold uppercase">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> All centres
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-4xl leading-none font-black sm:text-5xl">{centre.id} — {centre.name}</h1>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${st.pill}`}>
                <span className={`size-1.5 rounded-full ${st.dot}`} aria-hidden="true" /> {st.label}
              </span>
              {!centre.has_recent_data && (
                <span className="bg-ink-soft/15 text-ink-soft rounded-full px-3 py-1 text-xs font-semibold">No recent data</span>
              )}
            </div>
            <p className="text-ink-soft mt-2 text-sm tabular-nums">
              {centre.city}, {centre.state} · Sanctioned capacity: {centre.capacity} · Open alerts: {centre.open_alert_count}
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
            <div className="border-rule bg-paper rounded-2xl border px-4 py-2.5 text-left sm:text-right">
              <p className="text-ink-soft text-[11px] font-semibold uppercase">Latest Reported</p>
              <p className="font-display text-3xl leading-none font-black tabular-nums">{centre.latest_reported ?? '—'}</p>
            </div>
            <div className="border-rule bg-paper rounded-2xl border px-4 py-2.5 text-left sm:text-right">
              <p className="text-ink-soft text-[11px] font-semibold uppercase">Est. Visible Occ.</p>
              <p className="font-display text-blue text-3xl leading-none font-black tabular-nums">{centre.latest_detected ?? '—'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-rule bg-paper-raised min-w-0 space-y-5 rounded-[24px] border p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl leading-none font-extrabold">Attendance vs Est. Visible Occupancy</h2>
            <p className="text-ink-soft mt-1 text-sm">One row per reported session.</p>
          </div>
          <form onSubmit={applyDateFilter} className="grid w-full grid-cols-2 items-end gap-2.5 sm:flex sm:w-auto sm:flex-wrap">
            <div>
              <label htmlFor="from-date" className="text-ink-soft block text-[11px] font-semibold uppercase">From</label>
              <input id="from-date" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
                className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="to-date" className="text-ink-soft block text-[11px] font-semibold uppercase">To</label>
              <input id="to-date" type="date" value={toDate} onChange={e => setToDate(e.target.value)}
                className="border-rule bg-paper text-ink w-full rounded-xl border px-3 py-1.5 text-xs" />
            </div>
            <button type="submit" className="bg-ink text-paper hover:bg-blue w-full rounded-full px-4 py-2 text-xs font-semibold sm:w-auto">Filter</button>
            <button type="button" onClick={resetDateFilter} className="border-rule w-full rounded-full border px-3.5 py-2 text-xs font-semibold sm:w-auto">Reset</button>
          </form>
        </div>

        <AttendanceChart rows={attendance} />

        <div className="max-h-72 overflow-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                <th className="pb-2.5 pr-4">Session Time</th>
                <th className="pb-2.5 pr-4 text-right">Reported</th>
                <th className="pb-2.5 pr-4 text-right">Est. Visible Occ.</th>
                <th className="pb-2.5 pr-4 text-right">Gap (R - H)</th>
                <th className="pb-2.5">Method</th>
              </tr>
            </thead>
            <tbody className="divide-rule divide-y">
              {attendance.map((row, idx) => (
                <tr key={`${row.session_time}-${idx}`}>
                  <td className="py-2.5 pr-4 tabular-nums">{fmtTime(row.session_time)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{row.reported_count}</td>
                  <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{row.detected_count ?? '—'}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{row.gap ?? '—'}</td>
                  <td className="text-ink-soft py-2.5">{row.method ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border-rule bg-paper-raised min-w-0 space-y-5 rounded-[24px] border p-4 sm:p-6">
          <div>
            <h2 className="font-display text-3xl leading-none font-extrabold">Equipment Inventory</h2>
            <p className="text-ink-soft mt-1 text-sm">Sanctioned quantities compared with latest detection.</p>
          </div>
          <InventoryChart items={inventory} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[380px] text-left text-sm">
              <thead>
                <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                  <th className="pb-2 pr-4">Item</th>
                  <th className="pb-2 pr-4 text-right">Sanctioned</th>
                  <th className="pb-2 pr-4 text-right">Detected</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-rule divide-y">
                {inventory.map(it => (
                  <tr key={it.item} className={it.status === 'short' ? 'bg-crimson/5' : ''}>
                    <td className="py-2.5 pr-4 font-semibold capitalize">{it.item}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{it.sanctioned_qty}</td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{it.detected_qty ?? '—'}</td>
                    <td className="py-2.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${INV_BADGE[it.status] || INV_BADGE.unknown}`}>
                        {it.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border-rule bg-paper-raised min-w-0 space-y-4 rounded-[24px] border p-4 sm:p-6">
          <div>
            <h2 className="font-display text-3xl leading-none font-extrabold">Detection History</h2>
            <p className="text-ink-soft mt-1 text-sm">Latest headcount and equipment snapshots.</p>
          </div>
          {detections.length === 0 ? (
            <EmptyState title="No detections yet" description="Upload a classroom snapshot to generate a detection." />
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead>
                  <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                    <th className="pb-2 pr-3">Time</th>
                    <th className="pb-2 pr-3 text-right">Est. Occ.</th>
                    <th className="pb-2 pr-3">Equipment</th>
                    <th className="pb-2">Model</th>
                  </tr>
                </thead>
                <tbody className="divide-rule divide-y">
                  {detections.map(d => (
                    <tr key={d.id}>
                      <td className="py-2.5 pr-3 text-xs tabular-nums">{fmtTime(d.timestamp)}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{d.headcount}</td>
                      <td className="text-ink-soft py-2.5 pr-3 text-xs tabular-nums">
                        {Object.entries(d.equipment_counts || {}).map(([k, v]) => `${k}:${v}`).join(', ')}
                      </td>
                      <td className="py-2.5">
                        {d.model === 'mock' ? (
                          <span className="bg-turmeric/15 text-turmeric inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                            <AlertTriangle className="size-3" aria-hidden="true" /> Simulated detection (mock)
                          </span>
                        ) : (
                          <span className="border-rule bg-paper rounded-full border px-2.5 py-0.5 text-xs font-medium">{d.model}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="border-rule bg-paper-raised min-w-0 space-y-4 rounded-[24px] border p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-3xl leading-none font-extrabold">Centre Alerts</h2>
          <p className="text-ink-soft text-xs">An alert is a reason for review, not proof of non-compliance.</p>
        </div>
        {!alertsReady ? (
          <p className="text-ink-soft text-sm">Centre alerts will appear here once the Alerts API (Phase 10) is connected.</p>
        ) : alerts.length === 0 ? (
          <EmptyState title="No alerts for this centre" description="No attendance or equipment alerts raised." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                  <th className="pb-2 pr-4">Date</th>
                  <th className="pb-2 pr-4">Type</th>
                  <th className="pb-2 pr-4">Severity</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2">Description</th>
                </tr>
              </thead>
              <tbody className="divide-rule divide-y">
                {alerts.map(a => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 text-xs tabular-nums">{fmtTime(a.timestamp)}</td>
                    <td className="py-2.5 pr-4">{a.type}</td>
                    <td className="py-2.5 pr-4 capitalize">{a.severity}</td>
                    <td className="py-2.5 pr-4 capitalize">{a.status.replace('_', ' ')}</td>
                    <td className="text-ink-soft py-2.5">{a.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
