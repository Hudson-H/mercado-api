import { DateRange } from '../types/date-range.types';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function isInvertedPeriod(from?: Date, to?: Date): boolean {
  if (!from || !to) {
    return false;
  }

  return startOfUtcDay(from).getTime() > startOfUtcDay(to).getTime();
}

export function toInclusiveDateRange(from: Date, to: Date): Required<DateRange>;
export function toInclusiveDateRange(from?: Date, to?: Date): DateRange;
export function toInclusiveDateRange(from?: Date, to?: Date): DateRange {
  return {
    gte: from ? startOfUtcDay(from) : undefined,
    lt: to ? new Date(startOfUtcDay(to).getTime() + DAY_IN_MS) : undefined,
  };
}
