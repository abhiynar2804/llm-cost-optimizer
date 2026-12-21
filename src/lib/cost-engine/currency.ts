/**
 * Consistent USD currency precision helpers.
 * Intermediate waterfall steps retain full IEEE-754 precision to prevent
 * rounding drift across levers; final DTO outputs round to 2 decimal places
 * (or 4 decimals where micro-savings matter internally).
 */
export function roundUsd(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function roundPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function clampPct(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.min(100, Math.max(0, pct));
}
