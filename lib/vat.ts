export const VAT_RATE = 5;

export function roundMoney(value: number): number {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

/**
 * The admin enters sale prices that already include VAT.
 * For a sale price of 100 AED with VAT 5%: excluding VAT 95.00, VAT 5% 5.00, total 100.00.
 */
export function vatFromInclusive(totalInclusive: number): { excl: number; vat: number; total: number } {
  const total = roundMoney(Math.max(0, Number(totalInclusive) || 0));
  const vat = roundMoney((total * VAT_RATE) / 100);
  const excl = roundMoney(total - vat);
  return { excl, vat, total };
}
