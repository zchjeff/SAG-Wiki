/** Parses tab-separated clipboard text into a rectangular table, or null. */
export function tableRowsFromText(text: string): string[][] | null {
  if (!text || !text.includes('\t')) return null;
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  if (lines.length < 2 || lines.length > 200) return null;
  const rows = lines.map(line => line.split('\t'));
  const width = rows[0].length;
  if (width < 2 || width > 30) return null;
  if (rows.some(row => row.length !== width)) return null;
  return rows;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Builds an HTML table whose first row is the header, for insertContent. */
export function tableHtmlFromRows(rows: string[][]): string {
  const head = rows[0].map(cell => `<th>${escapeHtml(cell) || '<br>'}</th>`).join('');
  const body = rows
    .slice(1)
    .map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell) || '<br>'}</td>`).join('')}</tr>`)
    .join('');
  return `<table><tbody><tr>${head}</tr>${body}</tbody></table>`;
}
