export const STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'purchased', label: 'Purchased' },
  { value: 'unavailable', label: 'Not available' },
  { value: 'delivered', label: 'Delivered' },
];

export const statusLabel = (value) =>
  STATUSES.find((status) => status.value === value)?.label ?? value;

export function formatDate(value, language = 'en') {
  if (!value) return '—';
  return new Intl.DateTimeFormat(language === 'bn' ? 'bn-BD' : 'en-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function formatMoney(value, language = 'en') {
  if (value === null || value === undefined || value === '') return language === 'bn' ? 'উল্লেখ নেই' : 'Not specified';
  return `৳${new Intl.NumberFormat(language === 'bn' ? 'bn-BD' : 'en-BD', {
    maximumFractionDigits: 2,
  }).format(Number(value))}`;
}

function safeSpreadsheetCell(value) {
  const text = String(value ?? '');
  const safeText = /^[\s]*[=+@\-\t\r]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function downloadCsv(requests) {
  const headers = [
    'Submitted At',
    'Name',
    'Department',
    'Phone',
    'Item',
    'Quantity',
    'Estimated Budget BDT',
    'Priority',
    'Notes',
    'Status',
  ];

  const rows = requests.map((request) => [
    formatDate(request.created_at),
    request.requester_name,
    request.department,
    request.phone,
    request.item_name,
    request.quantity,
    request.estimated_budget,
    request.priority,
    request.notes,
    statusLabel(request.status),
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(safeSpreadsheetCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = `carrylist-requests-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);
}
