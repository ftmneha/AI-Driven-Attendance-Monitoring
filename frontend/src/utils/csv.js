function escapeCell(value) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function downloadAlertsCsv(alerts = [], filename = 'compliance-alerts.csv') {
  const headers = [
    'ID',
    'Centre',
    'Timestamp',
    'Type',
    'Severity',
    'Status',
    'Reported Count',
    'Est. Visible Occupancy',
    'Missing Items',
    'Description',
    'Remark',
    'Reviewed By',
    'Updated At',
  ];

  const rows = alerts.map(a => [
    a.id,
    a.centre_id,
    a.timestamp,
    a.type,
    a.severity,
    a.status,
    a.reported_count,
    a.detected_count,
    a.missing_items ? JSON.stringify(a.missing_items) : '',
    a.description,
    a.remark,
    a.reviewed_by,
    a.updated_at,
  ]);

  const lines = [headers, ...rows].map(row => row.map(escapeCell).join(','));
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
