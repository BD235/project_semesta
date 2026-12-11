export interface CsvTransactionRow {
  id: string;
  occurredAt: string;
  kind: string;
  walletName: string;
  categoryName: string;
  amount: string;
  note: string | null;
}

/**
 * Mencegah serangan Formula Injection pada aplikasi spreadsheet (Excel / Google Sheets)
 * sesuai docs/06_Keamanan.md:
 * Setiap string yang diawali karakter '=', '+', '-', atau '@' otomatis diberi prefiks tanda kutip tunggal ("'").
 */
export function sanitizeCsvCell(raw: string | null | undefined): string {
  const value = (raw ?? '').trim();
  if (value.length === 0) {
    return '""';
  }

  const startsWithFormulaTrigger =
    value.startsWith('=') ||
    value.startsWith('+') ||
    value.startsWith('-') ||
    value.startsWith('@');

  const safeValue = startsWithFormulaTrigger ? `'${value}` : value;
  const escapedQuotes = safeValue.replace(/"/g, '""');
  return `"${escapedQuotes}"`;
}

export function buildTransactionsCsvContent(rows: CsvTransactionRow[]): string {
  const headers = [
    'ID Transaksi',
    'Waktu Kejadian',
    'Jenis',
    'Dompet',
    'Kategori',
    'Nominal (IDR)',
    'Catatan',
  ];

  const csvLines = [
    headers.map((header) => sanitizeCsvCell(header)).join(','),
    ...rows.map((row) =>
      [
        sanitizeCsvCell(row.id),
        sanitizeCsvCell(row.occurredAt),
        sanitizeCsvCell(row.kind),
        sanitizeCsvCell(row.walletName),
        sanitizeCsvCell(row.categoryName),
        `"${row.amount.replace(/[^0-9-]/g, '')}"`,
        sanitizeCsvCell(row.note),
      ].join(','),
    ),
  ];

  return csvLines.join('\n');
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
