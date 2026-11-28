"use client";

import { formatRange, formatValue, sampleWord, type SiteMedian } from "./chart-data";
import type { ChartOption } from "./chart-options";

/**
 * Median per site as horizontal bars from zero, highest first. Each bar carries its value and sample count
 * as text, so the bar length is never the only cue. A list, so screen readers read one site per item.
 */
export function SiteBarChart({ rows, option }: { rows: SiteMedian[]; option: ChartOption }) {
  const largest = Math.max(...rows.map((row) => Math.abs(row.summary.median)), Number.MIN_VALUE);
  return (
    <ol className="site-bars" aria-label={`Median ${option.label.toLowerCase()} by site`}>
      {rows.map(({ site, summary }) => {
        const share = Math.max(Math.abs(summary.median) / largest, 0.004);
        return (
          <li key={site.id} className="site-bar-row" title={`Range ${formatRange(summary, option.decimals, option.unit)}`}>
            <span className="site-bar-name">{site.name}</span>
            <span className="site-bar-track" aria-hidden="true"><span className="site-bar-fill" style={{ width: `${share * 100}%` }} /></span>
            <span className="site-bar-value">
              <span className="ww-visually-hidden">median </span>
              <strong>{formatValue(summary.median, option.decimals, option.unit)}</strong>
              <span><span className="ww-visually-hidden">from </span>{sampleWord(summary.count)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
