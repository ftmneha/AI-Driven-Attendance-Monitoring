// Mirrors MASTER_PLAN Section 3.2 so the landing-page demo shows the real thresholds.
export const T_MIN = 1;

export const ATTENDANCE_BANDS = [
  { id: 'low', label: 'Low', range: 'Above trigger to 20%', max: 20 },
  { id: 'medium', label: 'Medium', range: 'Over 20% to 35%', max: 35 },
  { id: 'high', label: 'High', range: 'Over 35% to 50%', max: 50 },
  { id: 'critical', label: 'Critical', range: 'Over 50%', max: Infinity }
];

export const EQUIPMENT_BANDS = [
  { id: 'low', label: 'Low', range: '1–2 units short', max: 2 },
  { id: 'medium', label: 'Medium', range: '3–5 units short', max: 5 },
  { id: 'high', label: 'High', range: '6 or more short', max: Infinity }
];

export function evaluateAttendance(reported, detected) {
  const diff = Math.abs(detected - reported);
  const trigger = Math.max(T_MIN, 0.1 * reported);
  const gapPct = (diff / Math.max(reported, 1)) * 100;
  const raised = diff > trigger;
  const severity = raised ? ATTENDANCE_BANDS.find(b => gapPct <= b.max).id : null;
  return { gap: reported - detected, diff, trigger, gapPct, raised, severity };
}

export function evaluateEquipment(items) {
  const missing = items
    .map(i => ({ item: i.item, short: Math.max(0, i.sanctioned - i.detected) }))
    .filter(i => i.short > 0);
  const total = missing.reduce((s, i) => s + i.short, 0);
  const severity = total > 0 ? EQUIPMENT_BANDS.find(b => total <= b.max).id : null;
  return { missing, total, raised: total > 0, severity };
}
