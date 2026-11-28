/** Pure chart statistics. Type-only imports, so the node test runner can load this file directly. */
import type { DashboardObservationRecord, DashboardParameter, DashboardSite } from "@/lib/data/DashboardDataSource";

export interface Summary { count: number; min: number; max: number; median: number }

/** Count, minimum, maximum and median of finite values; null when there are none. */
export function summarize(values: number[]): Summary | null {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { count: sorted.length, min: sorted[0], max: sorted.at(-1)!, median };
}

/** A value with its unit. pH has no unit after the number. */
export function formatValue(value: number, decimals: number, unit: string) {
  const number = value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return unit && unit !== "pH" ? `${number} ${unit}` : number;
}

export function formatRange(summary: Summary, decimals: number, unit: string) {
  const min = summary.min.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${min} to ${formatValue(summary.max, decimals, unit)}`;
}

export const sampleWord = (count: number) => `${count} ${count === 1 ? "sample" : "samples"}`;

export interface PairPoint { observationId: string; siteId: string; observedAt: string; x: number; y: number }

/** Observations that carry both parameters. Nothing is interpolated or paired across observations. */
export function pairedPoints(records: DashboardObservationRecord[], x: DashboardParameter, y: DashboardParameter): PairPoint[] {
  return records.flatMap((record) => {
    const a = record.measurements[x], b = record.measurements[y];
    return a && b ? [{ observationId: record.observationId, siteId: record.siteId, observedAt: record.observedAt, x: a.value, y: b.value }] : [];
  });
}

export const countWith = (records: DashboardObservationRecord[], parameter: DashboardParameter) =>
  records.filter((record) => record.measurements[parameter]).length;

export interface SiteMedian { site: DashboardSite; summary: Summary }

/** Median per site for one parameter, highest first. Sites without the parameter are left out, not shown as zero. */
export function siteMedians(records: DashboardObservationRecord[], sites: DashboardSite[], parameter: DashboardParameter): SiteMedian[] {
  const values = new Map<string, number[]>();
  for (const record of records) {
    const measurement = record.measurements[parameter];
    if (measurement) values.set(record.siteId, [...(values.get(record.siteId) ?? []), measurement.value]);
  }
  return sites.flatMap((site) => {
    const summary = summarize(values.get(site.id) ?? []);
    return summary ? [{ site, summary }] : [];
  }).sort((a, b) => b.summary.median - a.summary.median || a.site.code.localeCompare(b.site.code));
}

/** Rounded axis ticks that cover [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) { const pad = Math.abs(min) * 0.1 || 1; min -= pad; max += pad; }
  const raw = (max - min) / Math.max(count, 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((candidate) => candidate >= raw) ?? 10 * power;
  const ticks: number[] = [];
  for (let tick = Math.floor(min / step) * step; tick <= max + step * 1e-9; tick += step) ticks.push(Number(tick.toFixed(10)));
  if (ticks.at(-1)! < max) ticks.push(Number((ticks.at(-1)! + step).toFixed(10)));
  return ticks;
}

/** Step through options with wrap-around, for previous and next arrows. */
export function stepOption<T>(list: T[], current: T, direction: 1 | -1): T {
  const index = list.indexOf(current);
  return list[(index + direction + list.length) % list.length];
}
