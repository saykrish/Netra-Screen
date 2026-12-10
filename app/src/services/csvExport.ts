import type { ReferralRecord } from '../types/screening';

/**
 * Escapes CSV cells per RFC 4180 and neutralizes spreadsheet formula injection
 * prefixes (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

/**
 * Produces UTF-8 CSV with BOM (\uFEFF) so Hindi Devanagari text opens cleanly in Excel.
 */
export function buildReferralsCsv(records: ReferralRecord[]): string {
  const header = [
    'Name/ID',
    'Age',
    'Unit',
    'Village',
    'Date',
    'Score',
    'Risk',
    'Status',
    'Model',
  ];
  const rows = records.map((r) => [
    r.nameOrId,
    String(r.ageValue),
    r.ageUnit,
    r.village,
    r.createdAt,
    r.score.toFixed(3),
    r.risk === 'higher' ? 'Higher risk' : 'Low risk',
    r.status,
    r.isMock ? 'DEMO MODEL' : 'ONNX',
  ]);
  const lines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}
