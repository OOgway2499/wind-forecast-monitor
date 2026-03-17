export interface DataPoint {
  time: string;       // ISO string — target time (startTime)
  generation: number; // MW
}

export interface ForecastPoint extends DataPoint {
  publishTime: string;
  horizon: number; // hours between publishTime and startTime
}

export interface ChartPoint {
  time: string;
  actual?: number;
  forecast?: number;
}

/**
 * Given raw WINDFOR records for a date range, apply the horizon filter:
 * For each unique target time T, find the LATEST forecast whose publishTime
 * satisfies: publishTime <= T - horizonHours.
 *
 * Also enforces:
 *  - data from Jan 2025 onwards
 *  - forecast horizon between 0–48 hours
 */
export function applyHorizonFilter(
  records: ForecastPoint[],
  horizonHours: number
): DataPoint[] {
  const jan2025 = new Date("2025-01-01T00:00:00Z").getTime();

  // Group by target time
  const grouped = new Map<string, ForecastPoint[]>();
  for (const r of records) {
    const targetMs = new Date(r.time).getTime();
    if (targetMs < jan2025) continue;

    // Horizon validity check (0–48h)
    const horizonActual = r.horizon;
    if (horizonActual < 0 || horizonActual > 48) continue;

    if (!grouped.has(r.time)) grouped.set(r.time, []);
    grouped.get(r.time)!.push(r);
  }

  const result: DataPoint[] = [];

  for (const [targetTime, forecasts] of grouped) {
    const targetMs = new Date(targetTime).getTime();
    const cutoffMs = targetMs - horizonHours * 3600 * 1000;

    // Keep only forecasts published at least horizonHours before target
    const eligible = forecasts.filter(
      (f) => new Date(f.publishTime).getTime() <= cutoffMs
    );
    if (eligible.length === 0) continue;

    // Pick the latest eligible forecast
    eligible.sort(
      (a, b) =>
        new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime()
    );
    result.push({ time: targetTime, generation: eligible[0].generation });
  }

  result.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  return result;
}

/**
 * Merge actuals and forecasts into chart-ready data, aligned by time.
 */
export function mergeForChart(
  actuals: DataPoint[],
  forecasts: DataPoint[]
): ChartPoint[] {
  const map = new Map<string, ChartPoint>();

  for (const a of actuals) {
    map.set(a.time, { time: a.time, actual: a.generation });
  }
  for (const f of forecasts) {
    const existing = map.get(f.time) ?? { time: f.time };
    map.set(f.time, { ...existing, forecast: f.generation });
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime()
  );
}

/**
 * Format a datetime string to a compact display label.
 */
export function formatLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  });
}

/** Compute MAE between aligned actual/forecast pairs */
export function computeMAE(points: ChartPoint[]): number | null {
  const pairs = points.filter((p) => p.actual != null && p.forecast != null);
  if (pairs.length === 0) return null;
  const sum = pairs.reduce(
    (acc, p) => acc + Math.abs(p.actual! - p.forecast!),
    0
  );
  return sum / pairs.length;
}

/** Compute RMSE */
export function computeRMSE(points: ChartPoint[]): number | null {
  const pairs = points.filter((p) => p.actual != null && p.forecast != null);
  if (pairs.length === 0) return null;
  const sum = pairs.reduce(
    (acc, p) => acc + Math.pow(p.actual! - p.forecast!, 2),
    0
  );
  return Math.sqrt(sum / pairs.length);
}

/**
 * Compute a quantile from sorted absolute errors.
 * Uses linear interpolation between adjacent ranks.
 */
function quantile(sortedValues: number[], q: number): number {
  if (sortedValues.length === 0) return 0;
  if (sortedValues.length === 1) return sortedValues[0];
  const pos = (sortedValues.length - 1) * q;
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] + (pos - lower) * (sortedValues[upper] - sortedValues[lower]);
}

/** Compute Median Absolute Error (50th percentile of |actual − forecast|) */
export function computeMedianError(points: ChartPoint[]): number | null {
  const errors = points
    .filter((p) => p.actual != null && p.forecast != null)
    .map((p) => Math.abs(p.actual! - p.forecast!))
    .sort((a, b) => a - b);
  if (errors.length === 0) return null;
  return quantile(errors, 0.5);
}

/** Compute P99 Error (99th percentile of |actual − forecast|) */
export function computeP99Error(points: ChartPoint[]): number | null {
  const errors = points
    .filter((p) => p.actual != null && p.forecast != null)
    .map((p) => Math.abs(p.actual! - p.forecast!))
    .sort((a, b) => a - b);
  if (errors.length === 0) return null;
  return quantile(errors, 0.99);
}
