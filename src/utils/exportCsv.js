const messages = (list) => list.map((item) => item.message).join(' ');

const COLUMNS = [
  ['Line', (r) => r.line],
  ['Input', (r) => r.raw],
  ['Number', (r) => (r.kind === 'UNKNOWN' ? '' : r.normalized)],
  ['Result', (r) => r.status],
  ['Company or LLP', (r) => r.details?.entity],
  ['Listing', (r) => r.details?.listing],
  ['State', (r) => r.details?.state],
  ['Year', (r) => r.details?.year],
  ['Type', (r) => r.details?.companyType],
  ['Problems', (r) => messages(r.errors)],
  ['Warnings', (r) => messages(r.warnings)],
  ['Notes', (r) => messages(r.notes)],
  ['Suggestion', (r) => r.suggestion],
  ['Duplicate of line', (r) => r.duplicateOf],
];

function cell(value) {
  let text = String(value ?? '');
  // Excel runs cells that start with these as formulas. A quote makes them text.
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(results) {
  const rows = [
    COLUMNS.map(([title]) => title),
    ...results.map((r) => COLUMNS.map(([, read]) => read(r))),
  ];
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

export function downloadCsv(results) {
  // The leading mark tells Excel that the file is UTF-8.
  const blob = new Blob(['\uFEFF', toCsv(results)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cin-check-results.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
