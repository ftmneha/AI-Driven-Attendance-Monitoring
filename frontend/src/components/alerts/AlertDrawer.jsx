import { Check, ImageOff, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updateAlert } from '../../api/alerts';
import { getSnapshotImage } from '../../api/snapshots';
import { useAuth } from '../../context/AuthContext';

const STATUS_OPTIONS = [
  { id: 'pending', label: 'Pending' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'resolved', label: 'Resolved' },
];

const SEV_STYLE = {
  low: 'bg-sage/15 text-sage',
  medium: 'bg-turmeric/15 text-turmeric',
  high: 'bg-kiln/15 text-kiln',
  critical: 'bg-crimson/15 text-crimson',
};

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AlertDrawer({ alert, onClose, onUpdated }) {
  const { user } = useAuth();
  const canReview = user?.role === 'admin' || user?.role === 'monitoring_officer';

  const [status, setStatus] = useState(alert?.status || 'pending');
  const [remark, setRemark] = useState(alert?.remark || '');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    if (!alert) return;
    setStatus(alert.status);
    setRemark(alert.remark || '');
    setSaveError('');
    setSavedNotice(false);
  }, [alert]);

  useEffect(() => {
    if (!alert || !alert.snapshot_id) {
      setImageUrl('');
      setImageLoading(false);
      setImageError('');
      return undefined;
    }

    let active = true;
    let objectUrl = '';
    setImageLoading(true);
    setImageError('');

    getSnapshotImage(alert.snapshot_id)
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      })
      .catch(() => {
        if (active) setImageError('Could not load linked image.');
      })
      .finally(() => {
        if (active) setImageLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [alert]);

  useEffect(() => {
    if (!alert) return undefined;
    const onKeyDown = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [alert, onClose]);

  if (!alert) return null;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSavedNotice(false);
    try {
      const updated = await updateAlert(alert.id, { status, remark });
      setSavedNotice(true);
      onUpdated?.(updated);
    } catch (err) {
      setSaveError(err.response?.data?.detail || 'Failed to update alert status.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Alert #${alert.id}`}>
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />

      <div className="border-rule bg-paper-raised relative z-10 flex h-full w-full flex-col border-l shadow-2xl sm:max-w-lg">
        <div className="border-rule flex items-center justify-between gap-4 border-b px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-ink-soft text-xs font-semibold uppercase tabular-nums">
              Alert #{alert.id} · {alert.centre_id}
            </p>
            <h2 className="font-display mt-0.5 text-3xl leading-none font-black capitalize">
              {alert.type.replace('_', ' ')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alert details"
            className="border-rule hover:bg-paper-deep shrink-0 rounded-full border p-2 transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${SEV_STYLE[alert.severity] || ''}`}>
              {alert.severity} severity
            </span>
            <span className="border-rule bg-paper rounded-full border px-3 py-1 text-xs font-semibold capitalize">
              {alert.status.replace('_', ' ')}
            </span>
            <span className="text-ink-soft text-xs tabular-nums sm:ml-auto">{fmtTime(alert.timestamp)}</span>
          </div>

          <p className="border-rule bg-paper rounded-2xl border p-4 text-sm leading-relaxed">{alert.description}</p>

          {alert.reported_count !== null && alert.detected_count !== null ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="border-rule bg-paper rounded-2xl border p-3.5">
                <p className="text-ink-soft text-[11px] font-semibold uppercase">Reported Attendance</p>
                <p className="font-display mt-1 text-3xl leading-none font-black tabular-nums">{alert.reported_count}</p>
              </div>
              <div className="border-rule bg-paper rounded-2xl border p-3.5">
                <p className="text-ink-soft text-[11px] font-semibold uppercase">Est. Visible Occ.</p>
                <p className="font-display text-blue mt-1 text-3xl leading-none font-black tabular-nums">
                  {alert.detected_count}
                </p>
              </div>
            </div>
          ) : null}

          {alert.missing_items ? (
            <div className="space-y-2">
              <p className="text-ink-soft text-xs font-semibold uppercase">Equipment Shortfall</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(alert.missing_items).map(([item, qty]) => (
                  <span key={item} className="bg-crimson/15 text-crimson rounded-full px-3 py-1 text-xs font-semibold capitalize tabular-nums">
                    {item}: {qty} short
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-ink-soft text-xs font-semibold uppercase">Linked Classroom Image</p>
            {alert.snapshot_id === null || alert.snapshot_id === undefined ? (
              <div className="border-rule bg-paper text-ink-soft flex items-center gap-2.5 rounded-2xl border border-dashed px-4 py-5 text-sm">
                <ImageOff className="size-4 shrink-0" aria-hidden="true" />
                No linked image (seeded alert).
              </div>
            ) : imageLoading ? (
              <div className="border-rule bg-paper text-ink-soft flex h-40 items-center justify-center rounded-2xl border text-sm">
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                Loading image…
              </div>
            ) : imageError ? (
              <p className="text-crimson text-sm">{imageError}</p>
            ) : imageUrl ? (
              <img src={imageUrl} alt={`Snapshot ${alert.snapshot_id}`} className="border-rule w-full rounded-2xl border" />
            ) : null}
          </div>

          <div className="border-rule border-t pt-4">
            {canReview ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <p className="mb-2 text-sm font-semibold">Review Status</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {STATUS_OPTIONS.map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatus(opt.id)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          status === opt.id
                            ? 'border-ink bg-ink text-paper'
                            : 'border-rule bg-paper text-ink-soft hover:text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="alert-remark" className="mb-1.5 block text-sm font-semibold">
                    Reviewer Remark
                  </label>
                  <textarea
                    id="alert-remark"
                    rows={3}
                    value={remark}
                    onChange={e => setRemark(e.target.value)}
                    placeholder="Record verification notes or action taken…"
                    className="border-rule bg-paper text-ink focus:border-blue w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>

                {saveError ? <p className="text-crimson text-xs font-semibold">{saveError}</p> : null}
                {savedNotice ? (
                  <p className="text-sage flex items-center gap-1.5 text-xs font-semibold">
                    <Check className="size-3.5" aria-hidden="true" /> Review saved.
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-ink text-paper hover:bg-blue inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Review Update'}
                </button>
              </form>
            ) : (
              <div className="border-rule bg-paper space-y-2 rounded-2xl border p-4 text-sm">
                <p className="font-semibold">Reviewer Remark (Read-only)</p>
                <p className="text-ink-soft">{alert.remark || 'No remark recorded yet.'}</p>
                {alert.updated_at ? (
                  <p className="text-ink-soft text-xs tabular-nums">Last updated: {fmtTime(alert.updated_at)}</p>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <div className="border-rule bg-paper-deep/60 text-ink-soft border-t px-4 py-3 text-xs sm:px-6">
          An alert is a reason for review, not proof of non-compliance.
        </div>
      </div>
    </div>
  );
}
