export function formatMoney(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(value);
}

export function parseMoneyInput(value: string): number {
  const parsed = Number.parseFloat(value.replace(/,/g, "."));
  return Number.isFinite(parsed) ? parsed : 0;
}
