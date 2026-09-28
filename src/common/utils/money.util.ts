export function toCents(value: number): number {
  return Math.round(value * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function averageInCents(totalCents: number, count: number): number {
  return count > 0 ? Math.round(totalCents / count) : 0;
}
