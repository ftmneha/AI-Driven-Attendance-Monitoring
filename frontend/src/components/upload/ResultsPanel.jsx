import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSnapshotImage } from '../../api/snapshots';

const SEV_STYLE = {
  low: 'bg-sage/15 text-sage',
  medium: 'bg-turmeric/15 text-turmeric',
  high: 'bg-kiln/15 text-kiln',
  critical: 'bg-crimson/15 text-crimson',
};

export default function ResultsPanel({ result, reportedCount, sanctionedInventory = [] }) {
  const { snapshot, detection, alerts = [] } = result;
  const [imageUrl, setImageUrl] = useState('');
  const [imgError, setImgError] = useState('');
  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  const hasBoxes = Array.isArray(detection.boxes) && detection.boxes.length > 0;
  const diff = reportedCount - detection.headcount;
  const gapPct = ((Math.abs(diff) / Math.max(reportedCount, 1)) * 100).toFixed(1);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setImgError('');

    getSnapshotImage(snapshot.id)
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      })
      .catch(() => {
        if (active) setImgError('Unable to load uploaded snapshot image.');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [snapshot.id]);

  function drawBoxesIfPresent() {
    if (!hasBoxes || !imgRef.current || !canvasRef.current) return;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const box of detection.boxes) {
      if (!Array.isArray(box.xyxy) || box.xyxy.length !== 4) continue;
      const [x1, y1, x2, y2] = box.xyxy;
      const isPerson = box.label === 'person';
      const color = isPerson ? '#2140c8' : '#b9820a';
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, Math.round(canvas.width / 300));
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

      const text = `${box.label} ${Number(box.conf || 0).toFixed(2)}`;
      ctx.font = '600 13px Hanken Grotesk, sans-serif';
      const textW = ctx.measureText(text).width + 10;
      ctx.fillStyle = color;
      ctx.fillRect(x1, Math.max(0, y1 - 20), textW, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, x1 + 5, Math.max(14, y1 - 5));
    }
  }

  const sanctionedMap = new Map(sanctionedInventory.map(s => [s.item, s.sanctioned_qty]));
  const equipmentKeys = Array.from(
    new Set([...sanctionedMap.keys(), ...Object.keys(detection.equipment_counts || {})])
  );

  return (
    <div className="border-rule bg-paper-raised space-y-6 rounded-[24px] border p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-ink-soft text-xs font-semibold tracking-wider uppercase">
            Snapshot #{snapshot.id} · {snapshot.centre_id}
          </p>
          <h2 className="font-display mt-1 text-3xl leading-none font-black sm:text-4xl">
            Detection &amp; Compliance Results
          </h2>
        </div>

        {detection.model === 'mock' ? (
          <span className="bg-turmeric/15 text-turmeric inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold">
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            Simulated detection (mock)
          </span>
        ) : (
          <span className="bg-blue/15 text-blue rounded-full px-3.5 py-1.5 text-xs font-semibold">
            Model: {detection.model}
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border-rule bg-paper rounded-2xl border p-4">
          <p className="text-ink-soft text-xs font-semibold uppercase">Reported Attendance</p>
          <p className="font-display mt-2 text-4xl leading-none font-black tabular-nums">{reportedCount}</p>
        </div>
        <div className="border-rule bg-paper rounded-2xl border p-4">
          <p className="text-ink-soft text-xs font-semibold uppercase">Est. Visible Occupancy</p>
          <p className="font-display text-blue mt-2 text-4xl leading-none font-black tabular-nums">
            {detection.headcount}
          </p>
        </div>
        <div className="border-rule bg-paper rounded-2xl border p-4">
          <p className="text-ink-soft text-xs font-semibold uppercase">Gap (Reported − Est.)</p>
          <p className="font-display mt-2 text-4xl leading-none font-black tabular-nums">
            {diff > 0 ? `+${diff}` : diff}{' '}
            <span className="text-ink-soft text-xl font-bold">({gapPct}%)</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h3 className="font-display text-2xl leading-none font-extrabold">Equipment Comparison</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px] text-left text-sm">
              <thead>
                <tr className="border-rule text-ink-soft border-b text-xs font-semibold uppercase">
                  <th className="pb-2 pr-4">Item</th>
                  <th className="pb-2 pr-4 text-right">Sanctioned</th>
                  <th className="pb-2 pr-4 text-right">Detected</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-rule divide-y">
                {equipmentKeys.map(item => {
                  const req = sanctionedMap.get(item);
                  const det = detection.equipment_counts?.[item] ?? 0;
                  const short = req !== undefined && det < req;
                  return (
                    <tr key={item} className={short ? 'bg-crimson/5' : ''}>
                      <td className="py-2.5 pr-4 font-semibold capitalize">{item}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{req ?? '—'}</td>
                      <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{det}</td>
                      <td className="py-2.5">
                        {req === undefined ? (
                          <span className="text-ink-soft text-xs">—</span>
                        ) : short ? (
                          <span className="bg-crimson/15 text-crimson rounded-full px-2.5 py-0.5 text-xs font-semibold">
                            Short ({req - det})
                          </span>
                        ) : (
                          <span className="bg-sage/15 text-sage rounded-full px-2.5 py-0.5 text-xs font-semibold">
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="font-display text-2xl leading-none font-extrabold">Alerts Raised</h3>
            {alerts.length === 0 ? (
              <div className="bg-sage/10 text-sage flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                No alerts raised — counts are within configured tolerance.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {alerts.map(a => (
                  <li key={a.id} className="border-rule bg-paper rounded-xl border p-3.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold capitalize">{a.type.replace('_', ' ')}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${SEV_STYLE[a.severity] || ''}`}>
                        {a.severity}
                      </span>
                    </div>
                    <p className="text-ink-soft mt-1 text-xs">{a.description}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-ink-soft text-xs">An alert is a reason for review, not proof of non-compliance.</p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-display text-2xl leading-none font-extrabold">Stored Evidence Image</h3>
          {imgError ? (
            <p className="text-crimson text-sm">{imgError}</p>
          ) : imageUrl ? (
            <div className="border-rule bg-paper relative overflow-hidden rounded-2xl border">
              <img
                ref={imgRef}
                src={imageUrl}
                alt={`Uploaded snapshot ${snapshot.id}`}
                onLoad={drawBoxesIfPresent}
                className="block h-auto w-full"
              />
              {hasBoxes ? (
                <canvas
                  ref={canvasRef}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                />
              ) : null}
            </div>
          ) : (
            <div className="border-rule bg-paper text-ink-soft flex h-52 items-center justify-center rounded-2xl border text-sm">
              Loading stored image…
            </div>
          )}
          <p className="text-ink-soft text-xs">
            {hasBoxes
              ? 'Bounding boxes rendered from YOLO detection coordinates.'
              : 'Mock detector returns counts only — bounding boxes appear when YOLOv8 is enabled.'}
          </p>
        </div>
      </div>
    </div>
  );
}
