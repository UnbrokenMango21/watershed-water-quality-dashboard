"use client";

import { useState } from "react";
import { formatValue, niceTicks, type PairPoint } from "./chart-data";
import type { ChartOption } from "./chart-options";
import { useChartSize } from "./ChartControls";
import { formatDateTime } from "./dashboard-utils";

const tickText = (value: number, decimals: number) => value.toLocaleString("en-US", { maximumFractionDigits: Math.min(decimals, 3) });
// "Nitrate (as N)" with unit "mg/L as N" reads as "Nitrate (mg/L as N)" on an axis.
const axisTitle = (option: ChartOption) => {
  const label = option.label.replace(/ \(as [NP]\)$/, "");
  return option.unit && option.unit !== "pH" ? `${label} (${option.unit})` : label;
};

/** One series of paired measurements from the same approved observation. Hand-built SVG, like TrendChart. */
export function ScatterChart({ points, x, y, siteName, summary, colorFor }: {
  points: PairPoint[];
  x: ChartOption;
  y: ChartOption;
  siteName: (siteId: string) => string;
  summary: string;
  /** Optional per-site color; without it every point uses the brand accent. */
  colorFor?: (siteId: string) => string;
}) {
  const { ref, size } = useChartSize({ width: 520, height: 240 }, points.length);
  const [hovered, setHovered] = useState<number | null>(null);

  const xs = points.map((point) => point.x), ys = points.map((point) => point.y);
  const xTicks = niceTicks(Math.min(...xs), Math.max(...xs));
  const yTicks = niceTicks(Math.min(...ys), Math.max(...ys));
  const [xMin, xMax] = [xTicks[0], xTicks.at(-1)!];
  const [yMin, yMax] = [yTicks[0], yTicks.at(-1)!];
  const plot = { left: 64, right: size.width - 18, top: 14, bottom: size.height - 44 };
  const xFor = (value: number) => plot.left + ((value - xMin) / (xMax - xMin || 1)) * (plot.right - plot.left);
  const yFor = (value: number) => plot.bottom - ((value - yMin) / (yMax - yMin || 1)) * (plot.bottom - plot.top);

  const point = hovered === null ? null : points[hovered];
  const px = point ? xFor(point.x) : 0, py = point ? yFor(point.y) : 0;
  const tooltipWidth = 200;
  const tooltipX = px > size.width - tooltipWidth - 16 ? px - tooltipWidth - 10 : px + 12;
  const tooltipY = Math.max(plot.top, Math.min(py - 30, plot.bottom - 64));

  return (
    <svg ref={ref} className="network-chart-svg" viewBox={`0 0 ${size.width} ${size.height}`} role="img" aria-label={summary} onMouseLeave={() => setHovered(null)}>
      {yTicks.map((tick) => (
        <g key={`y${tick}`}>
          <line x1={plot.left} x2={plot.right} y1={yFor(tick)} y2={yFor(tick)} className="chart-grid-line" />
          <text x={plot.left - 8} y={yFor(tick) + 4} textAnchor="end" className="chart-axis-label">{tickText(tick, y.decimals)}</text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <g key={`x${tick}`}>
          <line x1={xFor(tick)} x2={xFor(tick)} y1={plot.top} y2={plot.bottom} className="chart-grid-line" />
          <text x={xFor(tick)} y={plot.bottom + 15} textAnchor="middle" className="chart-axis-label">{tickText(tick, x.decimals)}</text>
        </g>
      ))}
      <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} className="chart-axis-line" />
      <line x1={plot.left} x2={plot.left} y1={plot.top} y2={plot.bottom} className="chart-axis-line" />
      <text x={(plot.left + plot.right) / 2} y={size.height - 6} textAnchor="middle" className="chart-unit-label">{axisTitle(x)}</text>
      <text x="12" y={(plot.top + plot.bottom) / 2} transform={`rotate(-90 12 ${(plot.top + plot.bottom) / 2})`} textAnchor="middle" className="chart-unit-label">{axisTitle(y)}</text>

      {points.map((item, index) => (
        <circle key={item.observationId} cx={xFor(item.x)} cy={yFor(item.y)} r={hovered === index ? 6 : 4.5} className="scatter-point" style={colorFor ? { fill: colorFor(item.siteId), fillOpacity: 0.9 } : undefined} />
      ))}
      {/* Hit targets larger than the marks, drawn last so they sit on top. */}
      {points.map((item, index) => (
        <circle key={`hit-${item.observationId}`} cx={xFor(item.x)} cy={yFor(item.y)} r={11} className="chart-hit-target" onMouseEnter={() => setHovered(index)} />
      ))}

      {point && (
        <g className="chart-tooltip" aria-hidden="true">
          <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height="60" rx="5" />
          <text x={tooltipX + 10} y={tooltipY + 16}>{siteName(point.siteId)}</text>
          <text x={tooltipX + 10} y={tooltipY + 31}>{formatDateTime(point.observedAt)}</text>
          <text x={tooltipX + 10} y={tooltipY + 49} className="chart-tooltip-value">
            {`${formatValue(point.x, x.decimals, x.unit)}, ${formatValue(point.y, y.decimals, y.unit)}`}
          </text>
        </g>
      )}
    </svg>
  );
}
