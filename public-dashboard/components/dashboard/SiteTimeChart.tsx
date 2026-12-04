"use client";

import { useState } from "react";
import { formatValue, niceTicks } from "./chart-data";
import type { ChartOption } from "./chart-options";
import { useChartSize } from "./ChartControls";

export interface TimePoint { observationId: string; observedAt: string; t: number; value: number }
export interface TimeSeries { siteId: string; name: string; color: string; points: TimePoint[] }

/** Visits more than this far apart are not joined by a line, so a gap in sampling reads as a gap. */
const GAP_MS = 45 * 24 * 60 * 60 * 1000;
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const yearLabel = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "UTC" });
const tickText = (value: number, decimals: number) => value.toLocaleString("en-US", { maximumFractionDigits: Math.min(decimals, 3) });
const axisTitle = (option: ChartOption) => {
  const label = option.label.replace(/ \(as [NP]\)$/, "");
  return option.unit && option.unit !== "pH" ? `${label} (${option.unit})` : label;
};

/** First-of-month ticks between two times, thinned so labels never collide. */
function monthTicks(tMin: number, tMax: number, maxTicks: number): number[] {
  const start = new Date(tMin);
  const ticks: number[] = [];
  for (let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1)); d.valueOf() <= tMax; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) ticks.push(d.valueOf());
  const step = Math.max(1, Math.ceil(ticks.length / Math.max(maxTicks, 1)));
  return ticks.filter((_, index) => index % step === 0);
}

/** One line per site over time. Hand-built SVG like the other dashboard charts; color always follows the site. */
export function SiteTimeChart({ series, option, summary, highlight }: {
  series: TimeSeries[];
  option: ChartOption;
  summary: string;
  highlight: string | null;
}) {
  const { ref, size } = useChartSize({ width: 900, height: 420 }, series.length);
  const [hover, setHover] = useState<{ series: number; point: number } | null>(null);

  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return null;
  const tMin = Math.min(...all.map((p) => p.t)), tMax = Math.max(...all.map((p) => p.t));
  const yTicks = niceTicks(Math.min(...all.map((p) => p.value)), Math.max(...all.map((p) => p.value)), 5);
  const [yMin, yMax] = [yTicks[0], yTicks.at(-1)!];
  const plot = { left: 64, right: size.width - 18, top: 14, bottom: size.height - 40 };
  const pad = (tMax - tMin) * 0.02 || 86400000;
  const xFor = (t: number) => plot.left + ((t - (tMin - pad)) / ((tMax + pad) - (tMin - pad))) * (plot.right - plot.left);
  const yFor = (v: number) => plot.bottom - ((v - yMin) / (yMax - yMin || 1)) * (plot.bottom - plot.top);
  const xTicks = monthTicks(tMin - pad, tMax + pad, Math.floor((plot.right - plot.left) / 70));

  const segments = (points: TimePoint[]) => {
    const out: TimePoint[][] = [];
    for (const point of points) {
      const last = out.at(-1);
      if (last && point.t - last.at(-1)!.t <= GAP_MS) last.push(point); else out.push([point]);
    }
    return out;
  };

  const active = hover ? series[hover.series] : null;
  const point = hover && active ? active.points[hover.point] : null;
  const px = point ? xFor(point.t) : 0, py = point ? yFor(point.value) : 0;
  const tooltipWidth = 196;
  const tooltipX = px > size.width - tooltipWidth - 20 ? px - tooltipWidth - 12 : px + 14;
  const tooltipY = Math.max(plot.top, Math.min(py - 34, plot.bottom - 64));
  const dimmed = (siteId: string) => (highlight && highlight !== siteId) || (active && active.siteId !== siteId);

  return (
    <svg ref={ref} className="network-chart-svg" viewBox={`0 0 ${size.width} ${size.height}`} role="img" aria-label={summary} onMouseLeave={() => setHover(null)}>
      {yTicks.map((tick) => (
        <g key={`y${tick}`}>
          <line x1={plot.left} x2={plot.right} y1={yFor(tick)} y2={yFor(tick)} className="chart-grid-line" />
          <text x={plot.left - 10} y={yFor(tick) + 4} textAnchor="end" className="chart-axis-label">{tickText(tick, option.decimals)}</text>
        </g>
      ))}
      {xTicks.map((tick, index) => {
        const date = new Date(tick);
        const showYear = index === 0 || date.getUTCMonth() === 0;
        return (
          <g key={`x${tick}`}>
            <line x1={xFor(tick)} x2={xFor(tick)} y1={plot.bottom} y2={plot.bottom + 4} className="chart-axis-line" />
            <text x={xFor(tick)} y={plot.bottom + 18} textAnchor="middle" className="chart-axis-label">{showYear ? `${monthLabel.format(date)} ${yearLabel.format(date)}` : monthLabel.format(date)}</text>
          </g>
        );
      })}
      <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} className="chart-axis-line" />
      <text x="14" y={(plot.top + plot.bottom) / 2} transform={`rotate(-90 14 ${(plot.top + plot.bottom) / 2})`} textAnchor="middle" className="chart-unit-label">{axisTitle(option)}</text>

      {series.map((s) => (
        <g key={s.siteId} className="time-series" data-dimmed={dimmed(s.siteId) ? "true" : undefined} style={{ color: s.color }}>
          {segments(s.points).map((segment, index) => segment.length > 1 ? (
            <polyline key={index} className="time-line" points={segment.map((p) => `${xFor(p.t)},${yFor(p.value)}`).join(" ")} />
          ) : null)}
          {s.points.map((p) => <circle key={p.observationId} cx={xFor(p.t)} cy={yFor(p.value)} r={4} className="time-point" />)}
        </g>
      ))}

      {/* Hit targets larger than the marks, drawn last so they sit on top. */}
      {series.map((s, si) => s.points.map((p, pi) => (
        <circle key={`hit-${p.observationId}`} cx={xFor(p.t)} cy={yFor(p.value)} r={11} className="chart-hit-target" onMouseEnter={() => setHover({ series: si, point: pi })} />
      )))}

      {point && active && (
        <g className="chart-tooltip" aria-hidden="true">
          <circle cx={px} cy={py} r={6} className="time-point-active" style={{ color: active.color }} />
          <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height="60" rx="5" />
          <text x={tooltipX + 10} y={tooltipY + 17}>{active.name}</text>
          <text x={tooltipX + 10} y={tooltipY + 32}>{dayLabel.format(new Date(point.t))}</text>
          <text x={tooltipX + 10} y={tooltipY + 50} className="chart-tooltip-value">{formatValue(point.value, option.decimals, option.unit)}</text>
        </g>
      )}
    </svg>
  );
}
