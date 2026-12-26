export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  return String(Number(value.toFixed(3)));
}

export function formatIncrementLabel(
  increment: number,
  unit: string | null,
): string {
  const amount = formatAmount(increment);
  return unit ? `+${amount} ${unit}` : `+${amount}`;
}

export function formatTotalLabel(total: number, unit: string | null): string {
  const amount = formatAmount(total);
  return unit ? `${amount} ${unit}` : amount;
}
