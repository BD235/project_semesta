const priceFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return `Rp ${priceFormatter.format(value)}`;
}

export function formatPriceWithUnit(value: number, unit: string): string {
  return `${formatPrice(value)} / ${unit}`;
}
