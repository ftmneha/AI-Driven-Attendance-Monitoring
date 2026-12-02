import { UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getCentres, getInventory } from '../api/centres';
import { uploadSnapshot } from '../api/snapshots';
import { ErrorState, LoadingState } from '../components/common/States';
import ResultsPanel from '../components/upload/ResultsPanel';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png']);
const SAMPLES = [
  { label: 'Sample 1 (14 trainees)', url: '/sample/classroom_sample_1.jpg', name: 'classroom_sample_1.jpg' },
  { label: 'Sample 2 (22 trainees)', url: '/sample/classroom_sample_2.jpg', name: 'classroom_sample_2.jpg' },
  { label: 'Sample 3 (8 trainees)', url: '/sample/classroom_sample_3.jpg', name: 'classroom_sample_3.jpg' },
];

function nowLocalInput() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function mapUploadError(err) {
  const status = err.response?.status;
  const detail = err.response?.data?.detail;
  if (status === 409) return detail || 'Duplicate image: this photo has already been uploaded for this centre.';
  if (status === 413) return detail || 'Image exceeds the 10 MB size limit.';
  if (status === 403) return detail || 'Permission denied: you can only upload for your assigned centre.';
  if (status === 400) return detail || 'Invalid image file or dimensions exceed 4000×4000 px.';
  return detail || 'Upload failed. Check your connection and try again.';
}

export default function UploadPage() {
  const [centres, setCentres] = useState([]);
  const [centreId, setCentreId] = useState('');
  const [reportedCount, setReportedCount] = useState('25');
  const [sessionTime, setSessionTime] = useState(nowLocalInput);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [inventory, setInventory] = useState([]);
  const [loadingCentres, setLoadingCentres] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [submittedReported, setSubmittedReported] = useState(0);

  const fetchCentres = useCallback(async () => {
    setLoadingCentres(true);
    setLoadError('');
    try {
      const list = await getCentres();
      setCentres(list);
      if (list.length > 0) setCentreId(prev => prev || list[0].id);
    } catch (err) {
      setLoadError(err.response?.data?.detail || 'Failed to load available centres.');
    } finally {
      setLoadingCentres(false);
    }
  }, []);

  useEffect(() => { fetchCentres(); }, [fetchCentres]);

  useEffect(() => {
    if (!centreId) return;
    getInventory(centreId).then(setInventory).catch(() => setInventory([]));
  }, [centreId]);

  useEffect(() => {
    if (!file) { setPreviewUrl(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function validateAndSelectFile(candidate) {
    setFormError('');
    if (!candidate) { setFile(null); return; }
    if (!ALLOWED_TYPES.has(candidate.type)) {
      setFormError('Invalid file type. Please choose a JPEG or PNG image.');
      setFile(null);
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setFormError('File exceeds the 10 MB limit.');
      setFile(null);
      return;
    }
    setFile(candidate);
  }

  async function pickSample(sample) {
    setFormError('');
    try {
      const resp = await fetch(sample.url);
      const blob = await resp.blob();
      validateAndSelectFile(new File([blob], sample.name, { type: 'image/jpeg' }));
    } catch {
      setFormError('Could not load sample image.');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!centreId) { setFormError('Please select a centre.'); return; }
    const parsed = Number(reportedCount);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setFormError('Reported attendance must be a non-negative whole number.');
      return;
    }
    if (!file) { setFormError('Please select a JPEG or PNG classroom photo.'); return; }

    const formData = new FormData();
    formData.append('centre_id', centreId);
    formData.append('reported_count', String(parsed));
    if (sessionTime) formData.append('session_time', new Date(sessionTime).toISOString());
    formData.append('file', file);

    setUploading(true);
    setProgress(0);
    try {
      const data = await uploadSnapshot(formData, setProgress);
      setSubmittedReported(parsed);
      setResult(data);
    } catch (err) {
      setFormError(mapUploadError(err));
    } finally {
      setUploading(false);
    }
  }

  if (loadingCentres) return <LoadingState label="Loading centres…" />;
  if (loadError) return <ErrorState message={loadError} onRetry={fetchCentres} />;

  return (
    <section className="space-y-6">
      <div>
        <p className="text-ink-soft text-xs font-semibold tracking-wider uppercase">Evidence Submission</p>
        <h1 className="font-display mt-1 text-4xl leading-none font-black sm:text-5xl">Upload Classroom Snapshot</h1>
      </div>

      <form onSubmit={handleSubmit} className="border-rule bg-paper-raised grid gap-6 rounded-[24px] border p-4 sm:p-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="upload-centre" className="mb-1.5 block text-sm font-semibold">Centre</label>
              <select
                id="upload-centre"
                value={centreId}
                onChange={e => setCentreId(e.target.value)}
                disabled={centres.length <= 1}
                className="border-rule bg-paper text-ink focus:border-blue w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none disabled:opacity-75"
              >
                {centres.map(c => (
                  <option key={c.id} value={c.id}>{c.id} — {c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-reported" className="mb-1.5 block text-sm font-semibold">Reported Attendance</label>
              <input
                id="upload-reported"
                type="number"
                min="0"
                step="1"
                value={reportedCount}
                onChange={e => setReportedCount(e.target.value)}
                className="border-rule bg-paper text-ink focus:border-blue w-full rounded-xl border px-3.5 py-2.5 text-sm tabular-nums outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="upload-time" className="mb-1.5 block text-sm font-semibold">Session Date &amp; Time</label>
            <input
              id="upload-time"
              type="datetime-local"
              value={sessionTime}
              onChange={e => setSessionTime(e.target.value)}
              className="border-rule bg-paper text-ink focus:border-blue w-full rounded-xl border px-3.5 py-2.5 text-sm tabular-nums outline-none"
            />
          </div>

          <div>
            <label htmlFor="upload-file" className="mb-1.5 block text-sm font-semibold">Classroom Photo (JPEG or PNG, max 10 MB)</label>
            <input
              id="upload-file"
              type="file"
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              onChange={e => validateAndSelectFile(e.target.files?.[0] || null)}
              className="border-rule bg-paper text-ink-soft file:bg-ink file:text-paper hover:file:bg-blue w-full rounded-xl border p-2 text-sm file:mr-3 file:rounded-full file:border-0 file:px-4 file:py-1.5 file:text-xs file:font-semibold"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-ink-soft text-xs font-medium">Demo samples:</span>
              {SAMPLES.map(s => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => pickSample(s)}
                  className="border-rule bg-paper hover:border-blue rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {formError ? (
            <div role="alert" className="border-crimson/40 bg-crimson/10 text-crimson rounded-xl border px-4 py-3 text-sm font-medium">
              {formError}
            </div>
          ) : null}

          {uploading ? (
            <div className="space-y-1.5">
              <div className="text-ink-soft flex justify-between text-xs font-semibold">
                <span>Uploading and analysing…</span>
                <span className="tabular-nums">{progress}%</span>
              </div>
              <div className="bg-paper-deep h-2 overflow-hidden rounded-full">
                <div className="bg-blue h-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={uploading || centres.length === 0}
            className="bg-ink text-paper hover:bg-blue inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-60 sm:w-auto"
          >
            <UploadCloud className="size-4" aria-hidden="true" />
            {uploading ? 'Processing…' : 'Upload & Run Detection'}
          </button>
        </div>

        <div className="border-rule bg-paper flex min-h-56 min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border p-4 text-center">
          {previewUrl ? (
            <div className="w-full space-y-2">
              <img src={previewUrl} alt="Selected snapshot preview" className="mx-auto max-h-64 rounded-xl object-contain" />
              <p className="text-ink-soft truncate text-xs tabular-nums">
                {file?.name} ({(file.size / 1024).toFixed(1)} KB)
              </p>
            </div>
          ) : (
            <p className="text-ink-soft text-sm">Select an image or sample to preview it here before uploading.</p>
          )}
        </div>
      </form>

      {result ? (
        <ResultsPanel result={result} reportedCount={submittedReported} sanctionedInventory={inventory} />
      ) : null}
    </section>
  );
}
