// Spreadsheet-safe CSV building. Account names and other user-typed text can
// start with characters that spreadsheet apps run as formulas (= + - @, tab,
// carriage return). Such cells get a leading apostrophe so they open as plain
// text. Pure numbers (e.g. "+966500000000", "-3") cannot run anything and are
// kept as they are so phone numbers stay readable.
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[+-]?\d+(\.\d+)?$/;

export function csvCell(value: unknown): string {
  let s = String(value ?? "");
  if (FORMULA_START.test(s) && !PLAIN_NUMBER.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(rows: unknown[][]): string {
  return "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
