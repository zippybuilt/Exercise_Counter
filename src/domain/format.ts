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

export function formatIntervalLabel(intervalMs: number): string {
  const totalMinutes = Math.round(intervalMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (hours > 0) {
    parts.push(hours === 1 ? '1 hour' : `${hours} hours`);
  }
  if (minutes > 0) {
    parts.push(minutes === 1 ? '1 minute' : `${minutes} minutes`);
  }
  return parts.join(' ') || '0 minutes';
}
