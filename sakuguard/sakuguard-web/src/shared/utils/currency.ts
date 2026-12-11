/**
 * Mengonversi nilai uang dari database/wire format ke BigInt secara aman
 * tanpa melewati tipe floating-point.
 */
export function parseRupiahBigInt(value: bigint | string | number): bigint {
  if (typeof value === 'bigint') {
    return value;
  }

  const cleaned = String(value).trim();
  if (!/^-?[0-9]+$/.test(cleaned)) {
    return 0n;
  }

  return BigInt(cleaned);
}

/**
 * Memformat nilai BigInt menjadi format mata uang Rupiah (contoh: Rp25.000)
 * murni menggunakan manipulasi string dari BigInt tanpa konversi ke float/number.
 */
export function formatRupiah(amount: bigint): string {
  const isNegative = amount < 0n;
  const absoluteDigits = (isNegative ? -amount : amount).toString();
  const formattedDigits = absoluteDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (isNegative) {
    return `-Rp${formattedDigits}`;
  }

  return `Rp${formattedDigits}`;
}
